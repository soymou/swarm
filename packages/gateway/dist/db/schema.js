import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
export const nodes = sqliteTable("nodes", {
    nodeId: text("node_id").primaryKey(),
    gatewayId: text("gateway_id").notNull(),
    apiKeyHash: text("api_key_hash").notNull(),
    metadata: text("metadata"), // JSON
    connectedAt: integer("connected_at", { mode: "timestamp_ms" }),
    lastSeenAt: integer("last_seen_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
export const agents = sqliteTable("agents", {
    agentId: text("agent_id").primaryKey(),
    nodeId: text("node_id")
        .notNull()
        .references(() => nodes.nodeId),
    name: text("name").notNull(),
    description: text("description"),
    permissions: text("permissions"), // JSON array
    metadata: text("metadata"), // JSON
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
export const sessions = sqliteTable("sessions", {
    sessionId: text("session_id").primaryKey(),
    members: text("members").notNull(), // JSON array of Address
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
export const memory = sqliteTable("memory", {
    id: text("id").primaryKey(),
    namespace: text("namespace").notNull(),
    key: text("key").notNull(),
    permissions: text("permissions"), // JSON: [{ agentId, access }]
    size: integer("size").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
export const peers = sqliteTable("peers", {
    gatewayId: text("gateway_id").primaryKey(),
    peerUrl: text("peer_url").notNull(),
    addedAt: integer("added_at", { mode: "timestamp_ms" }).notNull(),
});
export const apiKeys = sqliteTable("api_keys", {
    keyHash: text("key_hash").primaryKey(),
    nodeId: text("node_id").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
//# sourceMappingURL=schema.js.map