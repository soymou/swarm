import type { Message } from "@swarm/core";
import type { NodeConnection } from "./connections/node.js";
export declare class SessionManager {
    private sessions;
    create(): string;
    join(sessionId: string, agentId: string, conn: NodeConnection, replyTo: string): void;
    leave(sessionId: string, agentId: string): void;
    getMembers(sessionId: string): Array<{
        agentId: string;
        conn: NodeConnection;
    }>;
    broadcast(sessionId: string, msg: Message, excludeAgentId?: string): void;
    removeConnectionAgents(nodeId: string): void;
}
//# sourceMappingURL=sessions.d.ts.map