import { randomUUID } from "node:crypto"
import type { Address, Message } from "@swarm/core"
import { MessageType } from "@swarm/core"
import type { NodeConnection } from "./connections/node.js"

type SessionEntry = {
  sessionId: string
  members: Map<string, { agentId: string; conn: NodeConnection }>
  createdAt: number
}

export class SessionManager {
  private sessions = new Map<string, SessionEntry>()

  create(): string {
    const sessionId = randomUUID()
    this.sessions.set(sessionId, {
      sessionId,
      members: new Map(),
      createdAt: Date.now(),
    })
    return sessionId
  }

  join(sessionId: string, agentId: string, conn: NodeConnection, replyTo: string) {
    let session = this.sessions.get(sessionId)
    if (!session) {
      session = {
        sessionId,
        members: new Map(),
        createdAt: Date.now(),
      }
      this.sessions.set(sessionId, session)
    }

    session.members.set(agentId, { agentId, conn })

    const members: Address[] = Array.from(session.members.values()).map((m) => ({
      agentId: m.agentId,
      sessionId,
    }))

    conn.send({
      id: randomUUID(),
      type: MessageType.SESSION_JOINED,
      from: {},
      to: { agentId },
      ts: Date.now(),
      replyTo,
      payload: { sessionId, members },
    } satisfies Message)
  }

  leave(sessionId: string, agentId: string) {
    const session = this.sessions.get(sessionId)
    if (!session) return
    session.members.delete(agentId)
    if (session.members.size === 0) {
      this.sessions.delete(sessionId)
    }
  }

  getMembers(sessionId: string): Array<{ agentId: string; conn: NodeConnection }> {
    const session = this.sessions.get(sessionId)
    if (!session) return []
    return Array.from(session.members.values())
  }

  broadcast(sessionId: string, msg: Message, excludeAgentId?: string) {
    const members = this.getMembers(sessionId)
    for (const { agentId, conn } of members) {
      if (agentId !== excludeAgentId) {
        conn.send(msg)
      }
    }
  }

  removeConnectionAgents(nodeId: string) {
    for (const session of this.sessions.values()) {
      for (const [agentId, member] of session.members.entries()) {
        if (member.conn.nodeId === nodeId) {
          session.members.delete(agentId)
        }
      }
    }
  }
}
