import { Hono } from "hono"
import type { Gateway } from "../gateway.js"
import { agentsRouter } from "./agents.js"
import { memoryRouter } from "./memory.js"
import { nodesRouter } from "./nodes.js"
import { peersRouter } from "./peers.js"
import { sessionsRouter } from "./sessions.js"

export function buildApiRouter(gateway: Gateway) {
  const api = new Hono()
  api.route("/nodes", nodesRouter(gateway))
  api.route("/agents", agentsRouter(gateway))
  api.route("/sessions", sessionsRouter(gateway))
  api.route("/memory", memoryRouter())
  api.route("/peers", peersRouter(gateway))
  return api
}
