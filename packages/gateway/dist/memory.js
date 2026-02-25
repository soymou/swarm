import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { MessageType } from "@swarm/core";
import { and, eq } from "drizzle-orm";
import { config } from "./config.js";
import { getDb } from "./db/index.js";
import { memory as memoryTable } from "./db/schema.js";
export class MemoryManager {
    baseDir;
    constructor() {
        this.baseDir = join(config.dataDir, "memory");
        mkdirSync(this.baseDir, { recursive: true });
    }
    read(namespace, key, conn, replyTo) {
        const filePath = this.filePath(namespace, key);
        const found = existsSync(filePath);
        const value = found ? readFileSync(filePath, "utf-8") : null;
        conn.send({
            id: randomUUID(),
            type: MessageType.MEMORY_DATA,
            from: { gateway: conn.nodeId ?? "" },
            to: { nodeId: conn.nodeId ?? "" },
            ts: Date.now(),
            replyTo,
            payload: { namespace, key, value, found },
        });
    }
    write(payload, conn, replyTo) {
        const { namespace, key, value, permissions } = payload;
        const filePath = this.filePath(namespace, key);
        mkdirSync(dirname(filePath), { recursive: true });
        const content = typeof value === "string" ? value : Buffer.from(value).toString("utf-8");
        writeFileSync(filePath, content, "utf-8");
        const db = getDb();
        const id = `${namespace}/${key}`;
        const existing = db
            .select()
            .from(memoryTable)
            .where(and(eq(memoryTable.namespace, namespace), eq(memoryTable.key, key)))
            .get();
        const now = new Date();
        if (existing) {
            db.update(memoryTable)
                .set({
                permissions: permissions ? JSON.stringify(permissions) : null,
                size: content.length,
                updatedAt: now,
            })
                .where(eq(memoryTable.id, id))
                .run();
        }
        else {
            db.insert(memoryTable)
                .values({
                id,
                namespace,
                key,
                permissions: permissions ? JSON.stringify(permissions) : null,
                size: content.length,
                createdAt: now,
                updatedAt: now,
            })
                .run();
        }
        // Acknowledge write
        conn.send({
            id: randomUUID(),
            type: MessageType.MEMORY_DATA,
            from: { gateway: conn.nodeId ?? "" },
            to: { nodeId: conn.nodeId ?? "" },
            ts: Date.now(),
            replyTo,
            payload: { namespace, key, value: content, found: true },
        });
    }
    filePath(namespace, key) {
        // Sanitize to prevent path traversal
        const safeNamespace = namespace.replace(/[^a-zA-Z0-9_:-]/g, "_");
        const safeKey = key.replace(/[^a-zA-Z0-9_/.-]/g, "_");
        return join(this.baseDir, safeNamespace, safeKey);
    }
}
//# sourceMappingURL=memory.js.map