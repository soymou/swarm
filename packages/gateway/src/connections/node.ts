import { randomUUID } from "node:crypto"
import type {
  AgentMsgPayload,
  AgentRegisterPayload,
  MemoryReadPayload,
  MemoryWritePayload,
  Message,
  NodeHelloPayload,
  SessionJoinPayload,
  SessionLeavePayload,
  ToolResultPayload,
} from "@swarm/core"
import { ErrorCode, MessageType } from "@swarm/core"
import type { ServerWebSocket } from "bun"
import { generateSessionToken, validateApiKey } from "../auth.js"
import type { Gateway } from "../gateway.js"

export type NodeWsData = {
  nodeId: string | null
  sessionToken: string | null
}

export class NodeConnection {
  readonly ws: ServerWebSocket<NodeWsData>
  private gateway: Gateway
  nodeId: string | null = null

  constructor(ws: ServerWebSocket<NodeWsData>, gateway: Gateway) {
    this.ws = ws
    this.gateway = gateway
  }

  send(msg: Message) {
    this.ws.send(JSON.stringify(msg))
  }

  sendError(code: ErrorCode, message: string, replyTo?: string) {
    this.send({
      id: randomUUID(),
      type: MessageType.ERROR,
      from: { gateway: this.gateway.id },
      to: {},
      ts: Date.now(),
      replyTo,
      payload: { code, message },
    })
  }

  handleMessage(raw: string) {
    let msg: Message
    try {
      msg = JSON.parse(raw) as Message
    } catch {
      this.sendError(ErrorCode.INVALID_MESSAGE, "JSON parse error")
      return
    }

    switch (msg.type) {
      case MessageType.NODE_HELLO:
        this.handleNodeHello(msg as Message<NodeHelloPayload>)
        break
      case MessageType.AGENT_REGISTER:
        this.handleAgentRegister(msg as Message<AgentRegisterPayload>)
        break
      case MessageType.AGENT_MSG:
        this.handleAgentMsg(msg as Message<AgentMsgPayload>)
        break
      case MessageType.TOOL_RESULT:
        this.handleToolResult(msg as Message<ToolResultPayload>)
        break
      case MessageType.SESSION_JOIN:
        this.handleSessionJoin(msg as Message<SessionJoinPayload>)
        break
      case MessageType.SESSION_LEAVE:
        this.handleSessionLeave(msg as Message<SessionLeavePayload>)
        break
      case MessageType.MEMORY_READ:
        this.handleMemoryRead(msg as Message<MemoryReadPayload>)
        break
      case MessageType.MEMORY_WRITE:
        this.handleMemoryWrite(msg as Message<MemoryWritePayload>)
        break
      case MessageType.PING:
        this.handlePing(msg)
        break
      default:
        this.sendError(ErrorCode.INVALID_MESSAGE, `Unknown message type: ${msg.type}`, msg.id)
    }
  }

  private handleNodeHello(msg: Message<NodeHelloPayload>) {
    const { apiKey, nodeId } = msg.payload
    const registeredNodeId = validateApiKey(apiKey)
    if (!registeredNodeId) {
      this.sendError(ErrorCode.UNAUTHORIZED, "Invalid API key", msg.id)
      this.ws.close(1008, "Unauthorized")
      return
    }
    this.nodeId = registeredNodeId
    this.ws.data.nodeId = registeredNodeId
    const sessionToken = generateSessionToken(registeredNodeId)
    this.ws.data.sessionToken = sessionToken
    this.gateway.registerNode(registeredNodeId, this)

    const routingTable = this.gateway.getRoutingTable()
    this.send({
      id: randomUUID(),
      type: MessageType.NODE_WELCOME,
      from: { gateway: this.gateway.id },
      to: { nodeId: registeredNodeId },
      ts: Date.now(),
      replyTo: msg.id,
      payload: {
        sessionToken,
        gatewayId: this.gateway.id,
        routingTable,
      },
    })
    console.log(`[gateway] Node connected: ${registeredNodeId}`)
  }

  private handleAgentRegister(msg: Message<AgentRegisterPayload>) {
    if (!this.nodeId) {
      this.sendError(ErrorCode.UNAUTHORIZED, "Node not authenticated", msg.id)
      return
    }
    const { agentId, name, description, permissions, metadata } = msg.payload
    this.gateway.registerAgent({
      agentId,
      nodeId: this.nodeId,
      name,
      description,
      permissions: permissions ?? [],
      metadata,
    })

    this.send({
      id: randomUUID(),
      type: MessageType.AGENT_REGISTERED,
      from: { gateway: this.gateway.id },
      to: { nodeId: this.nodeId },
      ts: Date.now(),
      replyTo: msg.id,
      payload: {
        agentId,
        address: { gateway: this.gateway.id, nodeId: this.nodeId, agentId },
      },
    })

    // Broadcast routing update to all other nodes
    this.gateway.broadcastRoutingUpdate(
      [{ agentId, nodeId: this.nodeId, gatewayId: this.gateway.id }],
      [],
      this.nodeId,
    )
    console.log(`[gateway] Agent registered: ${agentId} on node ${this.nodeId}`)
  }

  private handleAgentMsg(msg: Message<AgentMsgPayload>) {
    if (!this.nodeId) {
      this.sendError(ErrorCode.UNAUTHORIZED, "Node not authenticated", msg.id)
      return
    }
    this.gateway.routeMessage(msg, this.nodeId)
  }

  private handleToolResult(msg: Message<ToolResultPayload>) {
    if (!this.nodeId) return
    // Route tool result back to the agent that invoked the tool
    this.gateway.routeMessage(msg, this.nodeId)
  }

  private handleSessionJoin(msg: Message<SessionJoinPayload>) {
    if (!this.nodeId) return
    this.gateway.sessions.join(msg.payload.sessionId, msg.payload.agentId, this, msg.id)
  }

  private handleSessionLeave(msg: Message<SessionLeavePayload>) {
    if (!this.nodeId) return
    this.gateway.sessions.leave(msg.payload.sessionId, msg.payload.agentId)
    this.send({
      id: randomUUID(),
      type: MessageType.SESSION_LEFT,
      from: { gateway: this.gateway.id },
      to: { nodeId: this.nodeId },
      ts: Date.now(),
      replyTo: msg.id,
      payload: { sessionId: msg.payload.sessionId },
    })
  }

  private handleMemoryRead(msg: Message<MemoryReadPayload>) {
    if (!this.nodeId) return
    this.gateway.memory.read(msg.payload.namespace, msg.payload.key, this, msg.id)
  }

  private handleMemoryWrite(msg: Message<MemoryWritePayload>) {
    if (!this.nodeId) return
    this.gateway.memory.write(msg.payload, this, msg.id)
  }

  private handlePing(msg: Message) {
    this.send({
      id: randomUUID(),
      type: MessageType.PONG,
      from: { gateway: this.gateway.id },
      to: msg.from,
      ts: Date.now(),
      replyTo: msg.id,
      payload: {},
    })
  }

  onClose() {
    if (this.nodeId) {
      const removedAgents = this.gateway.unregisterNode(this.nodeId)
      if (removedAgents.length > 0) {
        this.gateway.broadcastRoutingUpdate([], removedAgents, this.nodeId)
      }
      console.log(`[gateway] Node disconnected: ${this.nodeId}`)
    }
  }
}
