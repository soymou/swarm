import { randomUUID } from "node:crypto"
import type {
  AgentMsgPayload,
  LLMMessage,
  Message,
  Permission,
  ToolInvokePayload,
  ToolSpec,
} from "@swarm/core"
import { MessageType } from "@swarm/core"
import type { Node } from "./node.js"
import type { LLMProvider } from "./providers/index.js"
import type { Tool, ToolContext } from "./tool.js"

export type AgentOptions = {
  agentId?: string
  name: string
  description?: string
  systemPrompt?: string
  provider: LLMProvider
  tools?: Tool[]
  permissions?: Permission[]
  metadata?: Record<string, unknown>
  maxToolRounds?: number
}

export class Agent {
  readonly agentId: string
  readonly name: string
  readonly description: string
  readonly systemPrompt: string
  readonly permissions: Permission[]
  readonly metadata: Record<string, unknown>
  readonly tools: Tool[]

  private provider: LLMProvider
  private node: Node | null = null
  private messageHistory: LLMMessage[] = []
  private pendingReplies = new Map<string, (content: string) => void>()
  private pendingToolCalls = new Map<string, (result: unknown) => void>()
  private maxToolRounds: number

  constructor(opts: AgentOptions) {
    this.agentId = opts.agentId ?? randomUUID()
    this.name = opts.name
    this.description = opts.description ?? ""
    this.systemPrompt = opts.systemPrompt ?? "You are a helpful assistant."
    this.provider = opts.provider
    this.tools = opts.tools ?? []
    this.permissions = opts.permissions ?? []
    this.metadata = opts.metadata ?? {}
    this.maxToolRounds = opts.maxToolRounds ?? 10
  }

  /** Called by Node after connection to set the parent node */
  attachToNode(node: Node) {
    this.node = node
  }

  /** Send a direct chat message and await the reply */
  async chat(content: string): Promise<string> {
    this.messageHistory.push({ role: "user", content })
    const reply = await this.runLLMLoop()
    this.messageHistory.push({ role: "assistant", content: reply })
    return reply
  }

  /** Handle an incoming AGENT_MSG from another agent */
  handleIncomingMessage(msg: Message<AgentMsgPayload>) {
    const resolve = msg.replyTo ? this.pendingReplies.get(msg.replyTo) : undefined
    if (resolve) {
      this.pendingReplies.delete(msg.replyTo!)
      resolve(msg.payload.content)
      return
    }

    // Autonomous message — run LLM loop and reply
    this.messageHistory.push({ role: "user", content: msg.payload.content })
    void this.runLLMLoop().then((reply) => {
      this.messageHistory.push({ role: "assistant", content: reply })
      // Send reply back
      if (msg.from.agentId && this.node) {
        this.node.send({
          id: randomUUID(),
          type: MessageType.AGENT_MSG,
          from: { nodeId: this.node.nodeId, agentId: this.agentId },
          to: msg.from,
          ts: Date.now(),
          replyTo: msg.id,
          payload: { content: reply },
        } satisfies Message)
      }
    })
  }

  /** Handle TOOL_RESULT from gateway (for cross-agent tool invocations) */
  handleToolResult(toolCallId: string, result: unknown) {
    const resolve = this.pendingToolCalls.get(toolCallId)
    if (resolve) {
      this.pendingToolCalls.delete(toolCallId)
      resolve(result)
    }
  }

  /** Send a message to another agent and await reply */
  async sendMessage(toAgentId: string, content: string): Promise<string> {
    if (!this.node) throw new Error("Agent not attached to a node")
    const id = randomUUID()
    const promise = new Promise<string>((resolve) => {
      this.pendingReplies.set(id, resolve)
      setTimeout(() => {
        this.pendingReplies.delete(id)
        resolve("[timeout]")
      }, 30_000)
    })

    this.node.send({
      id,
      type: MessageType.AGENT_MSG,
      from: { nodeId: this.node.nodeId, agentId: this.agentId },
      to: { agentId: toAgentId },
      ts: Date.now(),
      payload: { content },
    } satisfies Message)

    return promise
  }

  private async runLLMLoop(): Promise<string> {
    const toolSpecs: ToolSpec[] = this.tools.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    }))

    const messages: LLMMessage[] = [
      { role: "system", content: this.systemPrompt },
      ...this.messageHistory,
    ]

    let rounds = 0
    let finalText = ""

    while (rounds < this.maxToolRounds) {
      rounds++
      let textBuffer = ""
      const toolCalls: Array<{ id: string; name: string; parameters: Record<string, unknown> }> = []

      for await (const chunk of this.provider.complete(messages, toolSpecs)) {
        if (chunk.type === "text") {
          textBuffer += chunk.text
        } else if (chunk.type === "tool_call") {
          toolCalls.push(chunk)
        } else if (chunk.type === "done") {
          break
        }
      }

      if (toolCalls.length === 0) {
        finalText = textBuffer
        break
      }

      // Add assistant message with tool calls
      messages.push({
        role: "assistant",
        content:
          textBuffer +
          (textBuffer ? "\n" : "") +
          toolCalls.map((tc) => `[Tool: ${tc.name}]`).join(" "),
      })

      // Execute all tool calls in parallel
      const toolResults = await Promise.all(
        toolCalls.map(async (tc) => {
          const result = await this.executeTool(tc.name, tc.parameters, tc.id)
          return { id: tc.id, name: tc.name, result }
        }),
      )

      // Add tool results to messages
      for (const { id, name, result } of toolResults) {
        messages.push({
          role: "tool",
          content: typeof result === "string" ? result : JSON.stringify(result),
          toolCallId: id,
          toolName: name,
        })
      }
    }

    return finalText
  }

  private async executeTool(
    name: string,
    parameters: Record<string, unknown>,
    toolCallId: string,
  ): Promise<unknown> {
    const ctx: ToolContext = {
      agentId: this.agentId,
      nodeId: this.node?.nodeId ?? "",
    }

    // Local tool
    const localTool = this.tools.find((t) => t.name === name)
    if (localTool) {
      try {
        return await localTool.execute(parameters, ctx)
      } catch (err) {
        return `Error: ${err instanceof Error ? err.message : String(err)}`
      }
    }

    // Remote tool via gateway TOOL_INVOKE
    if (this.node) {
      const promise = new Promise<unknown>((resolve) => {
        this.pendingToolCalls.set(toolCallId, resolve)
        setTimeout(() => {
          this.pendingToolCalls.delete(toolCallId)
          resolve(`Error: tool ${name} timed out`)
        }, 15_000)
      })

      this.node.send({
        id: randomUUID(),
        type: MessageType.TOOL_INVOKE,
        from: { nodeId: this.node.nodeId, agentId: this.agentId },
        to: { gateway: this.node.gatewayId },
        ts: Date.now(),
        payload: {
          toolCallId,
          toolName: name,
          parameters,
          agentId: this.agentId,
        } satisfies ToolInvokePayload,
      } satisfies Message)

      return promise
    }

    return `Error: tool ${name} not found`
  }
}
