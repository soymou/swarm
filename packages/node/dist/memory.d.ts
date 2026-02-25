import type { MemoryDataPayload, Message } from "@swarm/core";
import type { Node } from "./node.js";
export declare class MemoryClient {
    private node;
    private pending;
    constructor(node: Node);
    /** Called by Node when a MEMORY_DATA response arrives */
    handleResponse(msg: Message<MemoryDataPayload>): void;
    read(namespace: string, key: string): Promise<string | null>;
    write(namespace: string, key: string, value: string, permissions?: Array<{
        agentId: string;
        access: "r" | "rw";
    }>): Promise<void>;
}
//# sourceMappingURL=memory.d.ts.map