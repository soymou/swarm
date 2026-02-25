import { Hono } from "hono";
export function agentsRouter(gateway) {
    const app = new Hono();
    app.get("/", (c) => {
        const agents = Array.from(gateway.routingTable.values());
        return c.json({ agents });
    });
    return app;
}
//# sourceMappingURL=agents.js.map