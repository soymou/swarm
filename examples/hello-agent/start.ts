/**
 * hello-agent — end-to-end demo
 *
 * Starts a gateway + node in a single process.
 * Run: bun run examples/hello-agent/start.ts
 *
 * Required env (one of):
 *   ANTHROPIC_API_KEY
 *   ANTHROPIC_OAUTH_TOKEN
 */

import { registerApiKey } from "@swarm/gateway/src/auth.js"
import { config } from "@swarm/gateway/src/config.js"
import { createServer } from "@swarm/gateway/src/server.js"
import { createNode } from "@swarm/sdk"
import { makeAssistant } from "./agents/assistant.js"

// ─── 1. Start gateway ────────────────────────────────────────────────────────

const { gateway, wsHandler, fetch } = createServer()

Bun.serve({
  port: config.port,
  fetch,
  websocket: wsHandler,
})

console.log(`[demo] Gateway listening on port ${config.port}`)

// ─── 2. Register a node API key ───────────────────────────────────────────────

const nodeId = "demo-node-1"
const apiKey = registerApiKey(nodeId)
console.log(`[demo] Node "${nodeId}" API key: ${apiKey}`)

// ─── 3. Create node + agent ────────────────────────────────────────────────────

const node = createNode({
  gateway: `ws://localhost:${config.port}`,
  apiKey,
  nodeId,
})

const agent = await makeAssistant()
node.add(agent)

await node.connect()
console.log(`[demo] Node connected, agent ID: ${agent.agentId}`)

// ─── 4. Chat ──────────────────────────────────────────────────────────────────

console.log("\n[demo] Sending: 'Please greet World'")
const reply = await agent.chat("Please greet World")
console.log(`[demo] Agent replied: ${reply}`)

// ─── 5. Memory demo ──────────────────────────────────────────────────────────

await node.memory.write(`agent:${agent.agentId}`, "last-reply", reply)
const stored = await node.memory.read(`agent:${agent.agentId}`, "last-reply")
console.log(`[demo] Memory round-trip: "${stored}"`)

// ─── 6. Keep alive (Ctrl+C to exit) ─────────────────────────────────────────

console.log("\n[demo] Done! Press Ctrl+C to exit.")
process.on("SIGINT", () => {
  node.disconnect()
  process.exit(0)
})
