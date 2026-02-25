import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { registerApiKey } from "../auth.js";
import { getDb } from "../db/index.js";
import { nodes } from "../db/schema.js";
export function nodesRouter(gateway) {
    const app = new Hono();
    // POST /api/nodes/register — generate API key for a new or existing node
    app.post("/register", async (c) => {
        const body = await c.req.json();
        const nodeId = body.nodeId ?? randomUUID();
        const apiKey = registerApiKey(nodeId);
        const db = getDb();
        const now = new Date();
        db.insert(nodes)
            .values({
            nodeId,
            gatewayId: gateway.id,
            apiKeyHash: "",
            metadata: body.metadata ? JSON.stringify(body.metadata) : null,
            createdAt: now,
        })
            .onConflictDoUpdate({
            target: nodes.nodeId,
            set: { metadata: body.metadata ? JSON.stringify(body.metadata) : null },
        })
            .run();
        return c.json({ nodeId, apiKey });
    });
    // GET /api/nodes — list connected nodes
    app.get("/", (c) => {
        const connected = Array.from(gateway.nodeConnections.keys()).map((nodeId) => ({
            nodeId,
            connectedAt: Date.now(),
        }));
        return c.json({ nodes: connected });
    });
    return app;
}
//# sourceMappingURL=nodes.js.map