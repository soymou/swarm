import { Hono } from "hono"
import type { Gateway } from "../gateway.js"

export function sessionsRouter(gateway: Gateway) {
  const app = new Hono()

  app.post("/", (c) => {
    const sessionId = gateway.sessions.create()
    return c.json({ sessionId })
  })

  return app
}
