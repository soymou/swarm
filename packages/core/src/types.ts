import type { ErrorCode, MessageType } from "./constants.js"

// ─── Addressing ──────────────────────────────────────────────────────────────

export type Address = {
  gateway?: string
  nodeId?: string
  agentId?: string
  sessionId?: string
}

// ─── Core envelope ───────────────────────────────────────────────────────────

export type Message<T = unknown> = {
  id: string // UUID v4
  type: MessageType
  from: Address
  to: Address
  ts: number // Unix ms
  replyTo?: string
  payload: T
}

// ─── Permissions ─────────────────────────────────────────────────────────────

export type Permission = {
  resource: `session:${string}` | `memory:${string}` | `agent:${string}`
  access: "r" | "rw" | "invoke"
}

// ─── Agent info ──────────────────────────────────────────────────────────────

export type AgentInfo = {
  agentId: string
  nodeId: string
  name: string
  description?: string
  permissions: Permission[]
  metadata?: Record<string, unknown>
}

export type NodeInfo = {
  nodeId: string
  gatewayId: string
  metadata?: Record<string, unknown>
  connectedAt: number
}

// ─── Payload types ───────────────────────────────────────────────────────────

export type NodeHelloPayload = {
  apiKey: string
  nodeId: string
  metadata?: Record<string, unknown>
}

export type NodeWelcomePayload = {
  sessionToken: string
  gatewayId: string
  routingTable: RoutingEntry[]
}

export type AgentRegisterPayload = {
  agentId: string
  name: string
  description?: string
  permissions: Permission[]
  metadata?: Record<string, unknown>
}

export type AgentRegisteredPayload = {
  agentId: string
  address: Address
}

export type AgentMsgPayload = {
  content: string
  contentType?: "text" | "json"
  streaming?: boolean
}

export type MsgChunkPayload = {
  streamId: string
  chunk: string
  index: number
}

export type MsgEndPayload = {
  streamId: string
  totalChunks: number
}

export type ToolInvokePayload = {
  toolCallId: string
  toolName: string
  parameters: Record<string, unknown>
  agentId: string
}

export type ToolResultPayload = {
  toolCallId: string
  result: unknown
  error?: string
}

export type SessionJoinPayload = {
  sessionId: string
  agentId: string
}

export type SessionLeavePayload = {
  sessionId: string
  agentId: string
}

export type SessionJoinedPayload = {
  sessionId: string
  members: Address[]
}

export type MemoryReadPayload = {
  namespace: string
  key: string
}

export type MemoryWritePayload = {
  namespace: string
  key: string
  value: string | Uint8Array
  permissions?: Array<{ agentId: string; access: "r" | "rw" }>
}

export type MemoryDataPayload = {
  namespace: string
  key: string
  value: string | null
  found: boolean
}

export type RoutingEntry = {
  agentId: string
  nodeId: string
  gatewayId: string
}

export type RoutingUpdatePayload = {
  added: RoutingEntry[]
  removed: string[] // agentIds
}

export type ErrorPayload = {
  code: ErrorCode
  message: string
  requestId?: string
}

// ─── Gateway federation payloads ─────────────────────────────────────────────

export type GwHelloPayload = {
  gatewayId: string
  peerUrl: string
  agents: RoutingEntry[]
}

export type GwWelcomePayload = {
  gatewayId: string
  agents: RoutingEntry[]
}

export type GwRoutePayload = {
  message: Message
}

export type GwSyncPayload = {
  agents: RoutingEntry[]
}

// ─── LLM types ───────────────────────────────────────────────────────────────

export type LLMRole = "system" | "user" | "assistant" | "tool"

export type LLMMessage = {
  role: LLMRole
  content: string
  toolCallId?: string
  toolName?: string
}

export type ToolSpec = {
  name: string
  description: string
  parameters: JSONSchema
}

export type LLMChunk =
  | { type: "text"; text: string }
  | { type: "tool_call"; id: string; name: string; parameters: Record<string, unknown> }
  | { type: "done"; stopReason: string }

export type JSONSchema = {
  type?: string
  properties?: Record<string, JSONSchema>
  required?: string[]
  description?: string
  default?: unknown
  enum?: unknown[]
  items?: JSONSchema
  [key: string]: unknown
}

// ─── Auth types ───────────────────────────────────────────────────────────────

export type AuthCredential =
  | { type: "api_key"; key: string }
  | { type: "oauth"; token: string; refreshToken?: string; expiresAt?: number }
  | { type: "bearer"; token: string }
