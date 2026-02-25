import { randomUUID } from "node:crypto";
import { ErrorCode, MessageType } from "@swarm/core";
export class Router {
    gateway;
    constructor(gateway) {
        this.gateway = gateway;
    }
    route(msg, fromNodeId) {
        const { to } = msg;
        if (!to.agentId && !to.nodeId) {
            // Broadcast to all local nodes (e.g. routing updates)
            for (const conn of this.gateway.nodeConnections.values()) {
                conn.send(msg);
            }
            return;
        }
        // Try local routing first
        if (to.agentId) {
            const entry = this.gateway.routingTable.get(to.agentId);
            if (entry) {
                if (entry.gatewayId === this.gateway.id) {
                    // Local delivery
                    const conn = this.gateway.nodeConnections.get(entry.nodeId);
                    if (conn) {
                        conn.send(msg);
                        return;
                    }
                }
                else {
                    // Remote — forward to peer gateway
                    const peer = this.gateway.peerConnections.get(entry.gatewayId);
                    if (peer) {
                        peer.routeMessage(msg);
                        return;
                    }
                }
            }
        }
        if (to.nodeId) {
            const conn = this.gateway.nodeConnections.get(to.nodeId);
            if (conn) {
                conn.send(msg);
                return;
            }
        }
        // Not found — send error back to origin
        if (fromNodeId) {
            const originConn = this.gateway.nodeConnections.get(fromNodeId);
            if (originConn) {
                originConn.send({
                    id: randomUUID(),
                    type: MessageType.ERROR,
                    from: { gateway: this.gateway.id },
                    to: msg.from,
                    ts: Date.now(),
                    replyTo: msg.id,
                    payload: {
                        code: ErrorCode.AGENT_UNREACHABLE,
                        message: `Agent ${to.agentId ?? to.nodeId} not found`,
                        requestId: msg.id,
                    },
                });
            }
        }
    }
}
//# sourceMappingURL=router.js.map