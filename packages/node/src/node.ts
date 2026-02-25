import { randomUUID } from "node:crypto"
import type {
  AgentMsgPayload,
  AgentRegisteredPayload,
  MemoryDataPayload,
  Message,
  NodeWelcomePayload,
  RoutingUpdatePayload,
  SessionJoinedPayload,
  ToolResultPayload,
} from "@swarm/core"
import { MessageType } from "@swarm/core"
import type { Agent } from "./agent.js"
import { MemoryClient } from "./memory.js"
import { SessionClient } from "./session.js"

export type NodeConfig = {
  nodeId?: string
  gatewayUrl: string
  apiKey: string
  metadata?: Record<string, unknown>
  reconnectDelay?: number
  maxReconnectDelay?: number
}

export class Node {
  readonly nodeId: string
  gatewayId = ""

  private ws: WebSocket | null = null
  private config: NodeConfig
  private agents = new Map<string, Agent>()
  private reconnectDelay: number
  private maxReconnectDelay: number
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private connected = false
  private pendingRegistrations: Agent[] = []

  readonly memory: MemoryClient
  readonly session: SessionClient

  constructor(cfg: NodeConfig) {
    this.nodeId = cfg.nodeId ?? randomUUID()
    this.config = cfg
    this.reconnectDelay = cfg.reconnectDelay ?? 1000
    this.maxReconnectDelay = cfg.maxReconnectDelay ?? 30_000
    this.memory = new MemoryClient(this)
    this.session = new SessionClient(this)
  }

  add(agent: Agent) {
    this.agents.set(agent.agentId, agent)
    agent.attachToNode(this)
    if (this.connected) {
      void this.registerAgent(agent)
    } else {
      this.pendingRegistrations.push(agent)
    }
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Connection timeout")), 10_000)
      this.doConnect(() => {
        clearTimeout(timeout)
        resolve()
      })
    })
  }

  private doConnect(onReady?: () => void) {
    const wsUrl = this.config.gatewayUrl.replace(/^http/, "ws")
    const fullUrl = wsUrl.endsWith("/ws") ? wsUrl : `${wsUrl}/ws`

    console.log(`[node:${this.nodeId}] Connecting to ${fullUrl}`)
    this.ws = new WebSocket(fullUrl)

    this.ws.onopen = () => {
      console.log(`[node:${this.nodeId}] WS connected, sending NODE_HELLO`)
      this.reconnectDelay = this.config.reconnectDelay ?? 1000
      this.sendHello(onReady)
    }

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as Message
        this.handleMessage(msg)
      } catch (err) {
        console.error(`[node:${this.nodeId}] Parse error:`, err)
      }
    }

    this.ws.onclose = () => {
      this.connected = false
      console.log(`[node:${this.nodeId}] WS closed, reconnecting in ${this.reconnectDelay}ms`)
      this.scheduleReconnect()
    }

    this.ws.onerror = (err) => {
      console.error(`[node:${this.nodeId}] WS error:`, err)
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay)
      this.doConnect()
    }, this.reconnectDelay)
  }

  private sendHello(onReady?: () => void) {
    const id = randomUUID()
    this.send({
      id,
      type: MessageType.NODE_HELLO,
      from: { nodeId: this.nodeId },
      to: {},
      ts: Date.now(),
      payload: {
        apiKey: this.config.apiKey,
        nodeId: this.nodeId,
        metadata: this.config.metadata,
      },
    } satisfies Message)
    // Store callback for when we get NODE_WELCOME
    this._onWelcomeCallback = onReady ?? null
  }

  private _onWelcomeCallback: (() => void) | null = null

  send(msg: Message) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg))
    } else {
      console.warn(`[node:${this.nodeId}] Cannot send — WS not open`)
    }
  }

  private handleMessage(msg: Message) {
    switch (msg.type) {
      case MessageType.NODE_WELCOME:
        this.handleWelcome(msg as Message<NodeWelcomePayload>)
        break
      case MessageType.AGENT_REGISTERED:
        this.handleAgentRegistered(msg as Message<AgentRegisteredPayload>)
        break
      case MessageType.AGENT_MSG:
        this.handleAgentMsg(msg as Message<AgentMsgPayload>)
        break
      case MessageType.TOOL_RESULT:
        this.handleToolResult(msg as Message<ToolResultPayload>)
        break
      case MessageType.ROUTING_UPDATE:
        this.handleRoutingUpdate(msg as Message<RoutingUpdatePayload>)
        break
      case MessageType.MEMORY_DATA:
        this.memory.handleResponse(msg as Message<MemoryDataPayload>)
        break
      case MessageType.SESSION_JOINED:
        this.session.handleResponse(msg as Message<SessionJoinedPayload>)
        break
      case MessageType.PONG:
        break
      case MessageType.ERROR:
        console.error(`[node:${this.nodeId}] Gateway error:`, msg.payload)
        break
      default:
        console.warn(`[node:${this.nodeId}] Unknown message type: ${msg.type}`)
    }
  }

  private async handleWelcome(msg: Message<NodeWelcomePayload>) {
    this.gatewayId = msg.payload.gatewayId
    this.connected = true
    console.log(`[node:${this.nodeId}] Welcome from gateway ${this.gatewayId}`)

    // On reconnect: re-register all known agents.
    // On first connect: register agents added before connect() was called (pendingRegistrations).
    // Either way, iterating agents map covers both cases.
    this.pendingRegistrations = []
    for (const agent of this.agents.values()) {
      await this.registerAgent(agent)
    }

    this._onWelcomeCallback?.()
    this._onWelcomeCallback = null
  }

  private async registerAgent(agent: Agent) {
    this.send({
      id: randomUUID(),
      type: MessageType.AGENT_REGISTER,
      from: { nodeId: this.nodeId },
      to: { gateway: this.gatewayId },
      ts: Date.now(),
      payload: {
        agentId: agent.agentId,
        name: agent.name,
        description: agent.description,
        permissions: agent.permissions,
        metadata: agent.metadata,
      },
    } satisfies Message)
  }

  private handleAgentRegistered(msg: Message<AgentRegisteredPayload>) {
    console.log(`[node:${this.nodeId}] Agent registered: ${msg.payload.agentId}`)
  }

  private handleAgentMsg(msg: Message<AgentMsgPayload>) {
    const agentId = msg.to.agentId
    if (!agentId) return
    const agent = this.agents.get(agentId)
    if (agent) {
      agent.handleIncomingMessage(msg)
    }
  }

  private handleToolResult(msg: Message<ToolResultPayload>) {
    const agentId = msg.to.agentId
    if (!agentId) return
    const agent = this.agents.get(agentId)
    if (agent) {
      agent.handleToolResult(msg.payload.toolCallId, msg.payload.result)
    }
  }

  private handleRoutingUpdate(msg: Message<RoutingUpdatePayload>) {
    // Could maintain a local routing cache here
    console.log(
      `[node:${this.nodeId}] Routing update: +${msg.payload.added.length} -${msg.payload.removed.length}`,
    )
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.ws?.close()
  }
}
