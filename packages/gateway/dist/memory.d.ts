import type { MemoryWritePayload } from "@swarm/core";
import type { NodeConnection } from "./connections/node.js";
export declare class MemoryManager {
    private baseDir;
    constructor();
    read(namespace: string, key: string, conn: NodeConnection, replyTo: string): void;
    write(payload: MemoryWritePayload, conn: NodeConnection, replyTo: string): void;
    private filePath;
}
//# sourceMappingURL=memory.d.ts.map