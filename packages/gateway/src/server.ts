import type { ServerWebSocket } from "bun"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { buildApiRouter } from "./api/index.js"
import { NodeConnection, type NodeWsData } from "./connections/node.js"
import { Gateway } from "./gateway.js"

// Map to hold pre-auth connections (module-level so wsHandler can close them)
const pendingConns = new WeakMap<ServerWebSocket<NodeWsData>, NodeConnection>()

export function createServer() {
  const gateway = new Gateway()
  const app = new Hono()

  app.use("*", cors())

  // Health check
  app.get("/health", (c) => c.json({ ok: true, gatewayId: gateway.id }))

  // REST API
  app.route("/api", buildApiRouter(gateway))

  // Bun WebSocket handler
  const wsHandler = {
    open(ws: ServerWebSocket<NodeWsData>) {
      // Initialize data — Bun requires data to be set in the upgrade call,
      // but we set it here as a fallback
    },
    message(ws: ServerWebSocket<NodeWsData>, message: string | Buffer) {
      const nodeId = ws.data?.nodeId
      const conn =
        (nodeId ? gateway.nodeConnections.get(nodeId) : undefined) ??
        getOrCreatePendingConn(ws, gateway)
      conn.handleMessage(typeof message === "string" ? message : message.toString())
    },
    close(ws: ServerWebSocket<NodeWsData>) {
      const nodeId = ws.data?.nodeId
      if (nodeId) {
        const conn = gateway.nodeConnections.get(nodeId)
        conn?.onClose()
      }
      pendingConns.delete(ws)
    },
  }

  function getOrCreatePendingConn(ws: ServerWebSocket<NodeWsData>, gw: Gateway): NodeConnection {
    let conn = pendingConns.get(ws)
    if (!conn) {
      conn = new NodeConnection(ws, gw)
      pendingConns.set(ws, conn)
    }
    return conn
  }

  /** Bun fetch handler: upgrades /ws to WebSocket, delegates rest to Hono */
  function fetch(req: Request, server: ReturnType<typeof Bun.serve>) {
    const url = new URL(req.url)
    if (url.pathname === "/ws" || url.pathname === "/ws/peer") {
      const upgraded = server.upgrade(req, {
        data: { nodeId: null, sessionToken: null } satisfies NodeWsData,
      })
      if (upgraded) return undefined as unknown as Response
      return new Response("WebSocket upgrade failed", { status: 400 })
    }
    return app.fetch(req)
  }

  return { app, gateway, wsHandler, fetch }
}
