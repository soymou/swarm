import { Hono } from "hono";
import { getDb } from "../db/index.js";
import { memory as memoryTable } from "../db/schema.js";
export function memoryRouter() {
    const app = new Hono();
    app.get("/", (c) => {
        const db = getDb();
        const ns = c.req.query("namespace");
        const rows = db.select().from(memoryTable).all();
        const filtered = ns ? rows.filter((r) => r.namespace === ns) : rows;
        return c.json({ entries: filtered });
    });
    return app;
}
//# sourceMappingURL=memory.js.map