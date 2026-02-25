import { randomUUID } from "node:crypto";
import { MessageType } from "@swarm/core";
import { config } from "./config.js";
import { getDb } from "./db/index.js";
import { agents as agentsTable, nodes as nodesTable } from "./db/schema.js";
import { MemoryManager } from "./memory.js";
import { Router } from "./router.js";
import { SessionManager } from "./sessions.js";
export class Gateway {
    id;
    router;
    sessions;
    memory;
    // nodeId → connection
    nodeConnections = new Map();
    // agentId → routing entry
    routingTable = new Map();
    // peerId → peer connection
    peerConnections = new Map();
    // agentId → AgentInfo (in-memory cache)
    agentRegistry = new Map();
    constructor() {
        this.id = config.gatewayId;
        this.router = new Router(this);
        this.sessions = new SessionManager();
        this.memory = new MemoryManager();
    }
    registerNode(nodeId, conn) {
        this.nodeConnections.set(nodeId, conn);
        const db = getDb();
        const now = new Date();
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
            .run();
    }
    unregisterNode(nodeId) {
        this.nodeConnections.delete(nodeId);
        this.sessions.removeConnectionAgents(nodeId);
        // Remove all agents for this node from routing table
        const removed = [];
        for (const [agentId, entry] of this.routingTable.entries()) {
            if (entry.nodeId === nodeId && entry.gatewayId === this.id) {
                this.routingTable.delete(agentId);
                this.agentRegistry.delete(agentId);
                removed.push(agentId);
            }
        }
        return removed;
    }
    registerAgent(info) {
        const { agentId, nodeId } = info;
        this.agentRegistry.set(agentId, info);
        this.routingTable.set(agentId, { agentId, nodeId, gatewayId: this.id });
        const db = getDb();
        const now = new Date();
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
            .run();
    }
    routeMessage(msg, fromNodeId) {
        this.router.route(msg, fromNodeId);
    }
    getRoutingTable() {
        return Array.from(this.routingTable.values());
    }
    broadcastRoutingUpdate(added, removed, excludeNodeId) {
        const msg = {
            id: randomUUID(),
            type: MessageType.ROUTING_UPDATE,
            from: { gateway: this.id },
            to: {},
            ts: Date.now(),
            payload: { added, removed },
        };
        for (const [nodeId, conn] of this.nodeConnections.entries()) {
            if (nodeId !== excludeNodeId) {
                conn.send(msg);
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
            });
        }
    }
    mergePeerRoutes(peerId, entries) {
        // Remove old entries from this peer
        for (const [agentId, entry] of this.routingTable.entries()) {
            if (entry.gatewayId === peerId) {
                this.routingTable.delete(agentId);
            }
        }
        for (const entry of entries) {
            this.routingTable.set(entry.agentId, entry);
        }
        console.log(`[gateway] Merged ${entries.length} routes from peer ${peerId}`);
    }
    addPeer(peerId, peerUrl, conn) {
        this.peerConnections.set(peerId, conn);
    }
}
//# sourceMappingURL=gateway.js.map