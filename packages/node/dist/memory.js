import { randomUUID } from "node:crypto";
import { MessageType } from "@swarm/core";
export class MemoryClient {
    node;
    pending = new Map();
    constructor(node) {
        this.node = node;
    }
    /** Called by Node when a MEMORY_DATA response arrives */
    handleResponse(msg) {
        const resolve = msg.replyTo ? this.pending.get(msg.replyTo) : undefined;
        if (resolve) {
            this.pending.delete(msg.replyTo);
            resolve(msg.payload);
        }
    }
    async read(namespace, key) {
        const id = randomUUID();
        const promise = new Promise((resolve) => {
            this.pending.set(id, resolve);
            setTimeout(() => {
                this.pending.delete(id);
                resolve({ namespace, key, value: null, found: false });
            }, 5000);
        });
        this.node.send({
            id,
            type: MessageType.MEMORY_READ,
            from: { nodeId: this.node.nodeId },
            to: { gateway: this.node.gatewayId },
            ts: Date.now(),
            payload: { namespace, key },
        });
        const data = await promise;
        return data.value;
    }
    async write(namespace, key, value, permissions) {
        const id = randomUUID();
        const promise = new Promise((resolve) => {
            this.pending.set(id, () => resolve());
            setTimeout(() => {
                this.pending.delete(id);
                resolve();
            }, 5000);
        });
        this.node.send({
            id,
            type: MessageType.MEMORY_WRITE,
            from: { nodeId: this.node.nodeId },
            to: { gateway: this.node.gatewayId },
            ts: Date.now(),
            payload: { namespace, key, value, permissions },
        });
        await promise;
    }
}
//# sourceMappingURL=memory.js.map