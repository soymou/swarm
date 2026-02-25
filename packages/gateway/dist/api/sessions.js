import { Hono } from "hono";
export function sessionsRouter(gateway) {
    const app = new Hono();
    app.post("/", (c) => {
        const sessionId = gateway.sessions.create();
        return c.json({ sessionId });
    });
    return app;
}
//# sourceMappingURL=sessions.js.map