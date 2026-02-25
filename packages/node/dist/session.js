import { randomUUID } from "node:crypto";
import { MessageType } from "@swarm/core";
export class SessionClient {
    node;
    pending = new Map();
    constructor(node) {
        this.node = node;
    }
    handleResponse(msg) {
        const resolve = msg.replyTo ? this.pending.get(msg.replyTo) : undefined;
        if (resolve) {
            this.pending.delete(msg.replyTo);
            resolve(msg.payload);
        }
    }
    async join(sessionId, agentId) {
        const id = randomUUID();
        const promise = new Promise((resolve) => {
            this.pending.set(id, resolve);
            setTimeout(() => {
                this.pending.delete(id);
                resolve({ sessionId, members: [] });
            }, 5000);
        });
        this.node.send({
            id,
            type: MessageType.SESSION_JOIN,
            from: { nodeId: this.node.nodeId },
            to: { gateway: this.node.gatewayId },
            ts: Date.now(),
            payload: { sessionId, agentId },
        });
        return promise;
    }
    async leave(sessionId, agentId) {
        this.node.send({
            id: randomUUID(),
            type: MessageType.SESSION_LEAVE,
            from: { nodeId: this.node.nodeId },
            to: { gateway: this.node.gatewayId },
            ts: Date.now(),
            payload: { sessionId, agentId },
        });
    }
}
//# sourceMappingURL=session.js.map