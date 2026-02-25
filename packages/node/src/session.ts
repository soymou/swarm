import { randomUUID } from "node:crypto"
import type { Message, SessionJoinedPayload } from "@swarm/core"
import { MessageType } from "@swarm/core"
import type { Node } from "./node.js"

export class SessionClient {
  private node: Node
  private pending = new Map<string, (data: SessionJoinedPayload) => void>()

  constructor(node: Node) {
    this.node = node
  }

  handleResponse(msg: Message<SessionJoinedPayload>) {
    const resolve = msg.replyTo ? this.pending.get(msg.replyTo) : undefined
    if (resolve) {
      this.pending.delete(msg.replyTo!)
      resolve(msg.payload)
    }
  }

  async join(sessionId: string, agentId: string): Promise<SessionJoinedPayload> {
    const id = randomUUID()
    const promise = new Promise<SessionJoinedPayload>((resolve) => {
      this.pending.set(id, resolve)
      setTimeout(() => {
        this.pending.delete(id)
        resolve({ sessionId, members: [] })
      }, 5000)
    })

    this.node.send({
      id,
      type: MessageType.SESSION_JOIN,
      from: { nodeId: this.node.nodeId },
      to: { gateway: this.node.gatewayId },
      ts: Date.now(),
      payload: { sessionId, agentId },
    } satisfies Message)

    return promise
  }

  async leave(sessionId: string, agentId: string): Promise<void> {
    this.node.send({
      id: randomUUID(),
      type: MessageType.SESSION_LEAVE,
      from: { nodeId: this.node.nodeId },
      to: { gateway: this.node.gatewayId },
      ts: Date.now(),
      payload: { sessionId, agentId },
    } satisfies Message)
  }
}
