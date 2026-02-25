import type { AgentInfo, Message, RoutingEntry } from "@swarm/core";
import type { NodeConnection } from "./connections/node.js";
import type { PeerGatewayConnection } from "./connections/peer.js";
import { MemoryManager } from "./memory.js";
import { Router } from "./router.js";
import { SessionManager } from "./sessions.js";
export declare class Gateway {
    readonly id: string;
    readonly router: Router;
    readonly sessions: SessionManager;
    readonly memory: MemoryManager;
    nodeConnections: Map<string, NodeConnection>;
    routingTable: Map<string, RoutingEntry>;
    peerConnections: Map<string, PeerGatewayConnection>;
    private agentRegistry;
    constructor();
    registerNode(nodeId: string, conn: NodeConnection): void;
    unregisterNode(nodeId: string): string[];
    registerAgent(info: AgentInfo): void;
    routeMessage(msg: Message, fromNodeId: string | null): void;
    getRoutingTable(): RoutingEntry[];
    broadcastRoutingUpdate(added: RoutingEntry[], removed: string[], excludeNodeId?: string): void;
    mergePeerRoutes(peerId: string, entries: RoutingEntry[]): void;
    addPeer(peerId: string, peerUrl: string, conn: PeerGatewayConnection): void;
}
//# sourceMappingURL=gateway.d.ts.map