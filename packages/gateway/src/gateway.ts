import { randomUUID } from "node:crypto"
import type { AgentInfo, Message, RoutingEntry } from "@swarm/core"
import { MessageType } from "@swarm/core"
import { config } from "./config.js"
import type { NodeConnection } from "./connections/node.js"
import type { PeerGatewayConnection } from "./connections/peer.js"
import { getDb } from "./db/index.js"
import { agents as agentsTable, nodes as nodesTable } from "./db/schema.js"
import { MemoryManager } from "./memory.js"
import { Router } from "./router.js"
import { SessionManager } from "./sessions.js"

export class Gateway {
  readonly id: string
  readonly router: Router
  readonly sessions: SessionManager
  readonly memory: MemoryManager

  // nodeId → connection
  nodeConnections = new Map<string, NodeConnection>()
  // agentId → routing entry
  routingTable = new Map<string, RoutingEntry>()
  // peerId → peer connection
  peerConnections = new Map<string, PeerGatewayConnection>()
  // agentId → AgentInfo (in-memory cache)
  private agentRegistry = new Map<string, AgentInfo>()

  constructor() {
    this.id = config.gatewayId
    this.router = new Router(this)
    this.sessions = new SessionManager()
    this.memory = new MemoryManager()
  }

  registerNode(nodeId: string, conn: NodeConnection) {
    this.nodeConnections.set(nodeId, conn)
    const db = getDb()
    const now = new Date()
    db.insert(nodesTable)
      .values({
        nodeId,
        gatewayId: this.id,
        apiKeyHash: "",
        connectedAt: now,
        lastSeenAt: now,
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: nodesTable.nodeId,
        set: { connectedAt: now, lastSeenAt: now },
      })
      .run()
  }

  unregisterNode(nodeId: string): string[] {
    this.nodeConnections.delete(nodeId)
    this.sessions.removeConnectionAgents(nodeId)

    // Remove all agents for this node from routing table
    const removed: string[] = []
    for (const [agentId, entry] of this.routingTable.entries()) {
      if (entry.nodeId === nodeId && entry.gatewayId === this.id) {
        this.routingTable.delete(agentId)
        this.agentRegistry.delete(agentId)
        removed.push(agentId)
      }
    }
    return removed
  }

  registerAgent(info: AgentInfo) {
    const { agentId, nodeId } = info
    this.agentRegistry.set(agentId, info)
    this.routingTable.set(agentId, { agentId, nodeId, gatewayId: this.id })

    const db = getDb()
    const now = new Date()
    db.insert(agentsTable)
      .values({
        agentId,
        nodeId,
        name: info.name,
        description: info.description ?? null,
        permissions: JSON.stringify(info.permissions),
        metadata: info.metadata ? JSON.stringify(info.metadata) : null,
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: agentsTable.agentId,
        set: { name: info.name, description: info.description ?? null },
      })
      .run()
  }

  routeMessage(msg: Message, fromNodeId: string | null) {
    this.router.route(msg, fromNodeId)
  }

  getRoutingTable(): RoutingEntry[] {
    return Array.from(this.routingTable.values())
  }

  broadcastRoutingUpdate(added: RoutingEntry[], removed: string[], excludeNodeId?: string) {
    const msg: Message = {
      id: randomUUID(),
      type: MessageType.ROUTING_UPDATE,
      from: { gateway: this.id },
      to: {},
      ts: Date.now(),
      payload: { added, removed },
    }
    for (const [nodeId, conn] of this.nodeConnections.entries()) {
      if (nodeId !== excludeNodeId) {
        conn.send(msg)
      }
    }
    // Also broadcast to peers
    for (const peer of this.peerConnections.values()) {
      peer.send({
        id: randomUUID(),
        type: MessageType.GW_SYNC,
        from: { gateway: this.id },
        to: { gateway: peer.peerId },
        ts: Date.now(),
        payload: { agents: this.getRoutingTable() },
      })
    }
  }

  mergePeerRoutes(peerId: string, entries: RoutingEntry[]) {
    // Remove old entries from this peer
    for (const [agentId, entry] of this.routingTable.entries()) {
      if (entry.gatewayId === peerId) {
        this.routingTable.delete(agentId)
      }
    }
    for (const entry of entries) {
      this.routingTable.set(entry.agentId, entry)
    }
    console.log(`[gateway] Merged ${entries.length} routes from peer ${peerId}`)
  }

  addPeer(peerId: string, peerUrl: string, conn: PeerGatewayConnection) {
    this.peerConnections.set(peerId, conn)
  }
}
