import { Hono } from "hono"
import type { Gateway } from "../gateway.js"

export function agentsRouter(gateway: Gateway) {
  const app = new Hono()

  app.get("/", (c) => {
    const agents = Array.from(gateway.routingTable.values())
    return c.json({ agents })
  })

  return app
}
