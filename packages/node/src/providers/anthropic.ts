import Anthropic from "@anthropic-ai/sdk"
import type { AuthCredential, LLMChunk, LLMMessage, ToolSpec } from "@swarm/core"
import type { LLMProvider } from "./index.js"

export class AnthropicProvider implements LLMProvider {
  private client: Anthropic
  private model: string

  constructor(credential: AuthCredential, model = "claude-sonnet-4-6", baseURL?: string) {
    this.model = model

    const opts: ConstructorParameters<typeof Anthropic>[0] = { baseURL }

    if (credential.type === "api_key") {
      opts.apiKey = credential.key
      opts.authToken = null
    } else {
      // For OAuth/Subscription tokens (sk-ant-oat), use authToken and specific beta headers
      opts.authToken = credential.token
      opts.apiKey = null
      opts.defaultHeaders = {
        "anthropic-beta": "oauth-2025-04-20,interleaved-thinking-2025-05-14,context-management-2025-06-27,prompt-caching-scope-2026-01-05,structured-outputs-2025-12-15",
        "anthropic-dangerous-direct-browser-access": "true",
        "x-app": "cli",
      }
      opts.defaultQuery = {
        beta: "true",
      }
    }

    this.client = new Anthropic(opts)
  }

  async *complete(messages: LLMMessage[], tools: ToolSpec[]): AsyncIterable<LLMChunk> {
    const systemMessages = messages.filter((m) => m.role === "system")
    const chatMessages = messages.filter((m) => m.role !== "system")

    const anthropicMessages: Anthropic.MessageParam[] = chatMessages.map((m) => {
      if (m.role === "tool") {
        return {
          role: "user",
          content: [
            {
              type: "tool_result",
              tool_use_id: m.toolCallId!,
              content: m.content,
            },
          ],
        }
      }
      return {
        role: m.role as "user" | "assistant",
        content: m.content,
      }
    })

    const anthropicTools: Anthropic.Tool[] = tools.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: t.parameters as Anthropic.Tool.InputSchema,
    }))

    const stream = this.client.messages.stream({
      model: this.model,
      max_tokens: 8096,
      system: systemMessages.map((m) => m.content).join("\n"),
      messages: anthropicMessages,
      tools: anthropicTools.length > 0 ? anthropicTools : undefined,
    })

    for await (const event of stream) {
      if (event.type === "content_block_delta") {
        if (event.delta.type === "text_delta") {
          yield { type: "text", text: event.delta.text }
        } else if (event.delta.type === "input_json_delta") {
          // Tool input streaming — we buffer and emit on stop
        }
      } else if (event.type === "content_block_start") {
        if (event.content_block.type === "tool_use") {
          // Will be emitted as complete block on stop
        }
      } else if (event.type === "message_stop") {
        // Emit all tool calls from the final message
        const finalMessage = await stream.finalMessage()
        for (const block of finalMessage.content) {
          if (block.type === "tool_use") {
            yield {
              type: "tool_call",
              id: block.id,
              name: block.name,
              parameters: block.input as Record<string, unknown>,
            }
          }
        }
        yield { type: "done", stopReason: finalMessage.stop_reason ?? "end_turn" }
      }
    }
  }
}
