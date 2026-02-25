import type { AuthCredential, LLMChunk, LLMMessage, ToolSpec } from "@swarm/core"
import OpenAI from "openai"
import type { LLMProvider } from "./index.js"

export class OpenAIProvider implements LLMProvider {
  private client: OpenAI
  private model: string

  constructor(credential: AuthCredential, model = "gpt-4o", baseURL?: string) {
    this.model = model

    const opts: ConstructorParameters<typeof OpenAI>[0] = { baseURL }

    if (credential.type === "api_key") {
      opts.apiKey = credential.key
    } else if (credential.type === "oauth" || credential.type === "bearer") {
      // OpenAI SDK sends apiKey as Bearer token by default
      opts.apiKey = credential.token
    } else {
      throw new Error("Unsupported credential type for OpenAI")
    }

    this.client = new OpenAI(opts)
  }

  async *complete(messages: LLMMessage[], tools: ToolSpec[]): AsyncIterable<LLMChunk> {
    const oaiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = messages.map((m) => {
      if (m.role === "tool") {
        return {
          role: "tool",
          tool_call_id: m.toolCallId!,
          content: m.content,
        }
      }
      return {
        role: m.role as "system" | "user" | "assistant",
        content: m.content,
      }
    })

    const oaiTools: OpenAI.Chat.ChatCompletionTool[] = tools.map((t) => ({
      type: "function" as const,
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }))

    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: oaiMessages,
      tools: oaiTools.length > 0 ? oaiTools : undefined,
      stream: true,
    })

    const toolCallAccumulators = new Map<number, { id: string; name: string; args: string }>()

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta
      if (!delta) continue

      if (delta.content) {
        yield { type: "text", text: delta.content }
      }

      if (delta.tool_calls) {
        for (const tc of delta.tool_calls) {
          if (!toolCallAccumulators.has(tc.index)) {
            toolCallAccumulators.set(tc.index, {
              id: tc.id ?? "",
              name: tc.function?.name ?? "",
              args: "",
            })
          }
          const acc = toolCallAccumulators.get(tc.index)!
          if (tc.function?.arguments) acc.args += tc.function.arguments
          if (tc.id) acc.id = tc.id
          if (tc.function?.name) acc.name = tc.function.name
        }
      }

      if (chunk.choices[0]?.finish_reason) {
        for (const acc of toolCallAccumulators.values()) {
          try {
            const parameters = JSON.parse(acc.args) as Record<string, unknown>
            yield { type: "tool_call", id: acc.id, name: acc.name, parameters }
          } catch {
            yield { type: "tool_call", id: acc.id, name: acc.name, parameters: {} }
          }
        }
        yield { type: "done", stopReason: chunk.choices[0].finish_reason }
      }
    }
  }
}
