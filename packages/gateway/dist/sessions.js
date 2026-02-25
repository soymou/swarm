import { randomUUID } from "node:crypto";
import { MessageType } from "@swarm/core";
export class SessionManager {
    sessions = new Map();
    create() {
        const sessionId = randomUUID();
        this.sessions.set(sessionId, {
            sessionId,
            members: new Map(),
            createdAt: Date.now(),
        });
        return sessionId;
    }
    join(sessionId, agentId, conn, replyTo) {
        let session = this.sessions.get(sessionId);
        if (!session) {
            session = {
                sessionId,
                members: new Map(),
                createdAt: Date.now(),
            };
            this.sessions.set(sessionId, session);
        }
        session.members.set(agentId, { agentId, conn });
        const members = Array.from(session.members.values()).map((m) => ({
            agentId: m.agentId,
            sessionId,
        }));
        conn.send({
            id: randomUUID(),
            type: MessageType.SESSION_JOINED,
            from: {},
            to: { agentId },
            ts: Date.now(),
            replyTo,
            payload: { sessionId, members },
        });
    }
    leave(sessionId, agentId) {
        const session = this.sessions.get(sessionId);
        if (!session)
            return;
        session.members.delete(agentId);
        if (session.members.size === 0) {
            this.sessions.delete(sessionId);
        }
    }
    getMembers(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session)
            return [];
        return Array.from(session.members.values());
    }
    broadcast(sessionId, msg, excludeAgentId) {
        const members = this.getMembers(sessionId);
        for (const { agentId, conn } of members) {
            if (agentId !== excludeAgentId) {
                conn.send(msg);
            }
        }
    }
    removeConnectionAgents(nodeId) {
        for (const session of this.sessions.values()) {
            for (const [agentId, member] of session.members.entries()) {
                if (member.conn.nodeId === nodeId) {
                    session.members.delete(agentId);
                }
            }
        }
    }
}
//# sourceMappingURL=sessions.js.map