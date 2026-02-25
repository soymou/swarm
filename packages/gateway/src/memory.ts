import { randomUUID } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import type { MemoryWritePayload, Message } from "@swarm/core"
import { MessageType } from "@swarm/core"
import { and, eq } from "drizzle-orm"
import { config } from "./config.js"
import type { NodeConnection } from "./connections/node.js"
import { getDb } from "./db/index.js"
import { memory as memoryTable } from "./db/schema.js"

export class MemoryManager {
  private baseDir: string

  constructor() {
    this.baseDir = join(config.dataDir, "memory")
    mkdirSync(this.baseDir, { recursive: true })
  }

  read(namespace: string, key: string, conn: NodeConnection, replyTo: string) {
    const filePath = this.filePath(namespace, key)
    const found = existsSync(filePath)
    const value = found ? readFileSync(filePath, "utf-8") : null

    conn.send({
      id: randomUUID(),
      type: MessageType.MEMORY_DATA,
      from: { gateway: conn.nodeId ?? "" },
      to: { nodeId: conn.nodeId ?? "" },
      ts: Date.now(),
      replyTo,
      payload: { namespace, key, value, found },
    } satisfies Message)
  }

  write(payload: MemoryWritePayload, conn: NodeConnection, replyTo: string) {
    const { namespace, key, value, permissions } = payload
    const filePath = this.filePath(namespace, key)
    mkdirSync(dirname(filePath), { recursive: true })

    const content = typeof value === "string" ? value : Buffer.from(value).toString("utf-8")
    writeFileSync(filePath, content, "utf-8")

    const db = getDb()
    const id = `${namespace}/${key}`
    const existing = db
      .select()
      .from(memoryTable)
      .where(and(eq(memoryTable.namespace, namespace), eq(memoryTable.key, key)))
      .get()

    const now = new Date()
    if (existing) {
      db.update(memoryTable)
        .set({
          permissions: permissions ? JSON.stringify(permissions) : null,
          size: content.length,
          updatedAt: now,
        })
        .where(eq(memoryTable.id, id))
        .run()
    } else {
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
        .run()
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
    } satisfies Message)
  }

  private filePath(namespace: string, key: string): string {
    // Sanitize to prevent path traversal
    const safeNamespace = namespace.replace(/[^a-zA-Z0-9_:-]/g, "_")
    const safeKey = key.replace(/[^a-zA-Z0-9_/.-]/g, "_")
    return join(this.baseDir, safeNamespace, safeKey)
  }
}
