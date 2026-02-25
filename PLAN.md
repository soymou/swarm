# Swarm — Multi-Node AI Agentic System

## Project Overview

Distributed AI agentic system. Multiple machines (nodes) connect to a central gateway server
over WebSocket. Each node runs AI agents with different identities, tools, permissions, and
LLM backends. Agents communicate directly with each other across nodes. Multiple gateways
can peer-mesh for larger deployments.

**Stack:** TypeScript + Bun · WebSocket · SQLite (Drizzle) + filesystem · Zod schemas

---

## Implementation Progress

### ✅ Phase 1 — Scaffold + Core
- [x] Monorepo root (`package.json`, `tsconfig.base.json`, `biome.json`, `.env.example`)
- [x] `packages/core` — shared types, protocol constants, Zod schemas, skill definitions
  - `constants.ts` — `MessageType` enum, `ErrorCode` enum
  - `types.ts` — `Message<T>`, `Address`, `AgentInfo`, `Permission`, all payload types, `AuthCredential`
  - `schemas.ts` — Zod validators for all messages
  - `skill.ts` — `SkillDefinition` type, `skillParamsToJsonSchema()`

### ✅ Phase 2 — Gateway
- [x] `packages/gateway/src/config.ts` — env var config
- [x] `packages/gateway/src/db/schema.ts` — Drizzle schema (nodes, agents, sessions, memory, peers, api_keys)
- [x] `packages/gateway/src/db/index.ts` — SQLite singleton with inline migrations
- [x] `packages/gateway/src/auth.ts` — HMAC API key + session token validation
- [x] `packages/gateway/src/gateway.ts` — Gateway class (routing table, node/agent/peer registry)
- [x] `packages/gateway/src/router.ts` — local + cross-gateway message routing
- [x] `packages/gateway/src/sessions.ts` — `SessionManager` (join/leave/broadcast)
- [x] `packages/gateway/src/memory.ts` — `MemoryManager` (SQLite metadata + filesystem blobs)
- [x] `packages/gateway/src/connections/node.ts` — `NodeConnection` (all message types)
- [x] `packages/gateway/src/connections/peer.ts` — `PeerGatewayConnection` (federation)
- [x] `packages/gateway/src/api/` — REST: nodes, agents, sessions, memory, peers
- [x] `packages/gateway/src/server.ts` — Hono app + Bun WS handler
- [x] `packages/gateway/src/index.ts` — entry point

### ✅ Phase 3 — Node + Agent Runtime
- [x] `packages/node/src/providers/index.ts` — `LLMProvider` interface + factory
- [x] `packages/node/src/providers/anthropic.ts` — API key **and OAuth/bearer** support
- [x] `packages/node/src/providers/openai.ts` — API key **and OAuth/bearer** support
- [x] `packages/node/src/providers/gemini.ts` — API key **and OAuth token** support
- [x] `packages/node/src/tool.ts` — `Tool` type, `httpTool()` executor
- [x] `packages/node/src/agent.ts` — `Agent` class (LLM loop, tool dispatch, inter-agent messaging)
- [x] `packages/node/src/node.ts` — `Node` class (WS client, reconnect, agent registry)
- [x] `packages/node/src/memory.ts` — `MemoryClient` (gateway protocol)
- [x] `packages/node/src/session.ts` — `SessionClient` (gateway protocol)
- [x] `packages/node/src/skill-loader.ts` — `loadSkillFromFile()`, `skillToTool()`

### ✅ Phase 4 — SDK + Example
- [x] `packages/sdk/src/create-node.ts` — `createNode()`
- [x] `packages/sdk/src/create-agent.ts` — `createAgent()` with credential resolution
- [x] `packages/sdk/src/tool-builder.ts` — `tool(name, desc, zodSchema, fn)` helper
- [x] `packages/sdk/src/skill.ts` — `loadSkill(path)`, `defineSkill(def)`
- [x] `examples/hello-agent/start.ts` — gateway + node + agent in one process
- [x] `examples/hello-agent/agents/assistant.ts` — assistant with greet tool
- [x] `examples/hello-agent/skills/search.yaml` — HTTP skill definition

### ✅ Phase 5 — Memory + Sessions
- [x] Gateway `memory.ts` — `MEMORY_READ` / `MEMORY_WRITE` with filesystem + SQLite
- [x] Node `MemoryClient` — request/response with timeout
- [x] Gateway `sessions.ts` — `SESSION_JOIN` / `SESSION_LEAVE` / `SESSION_BROADCAST`
- [x] Node `SessionClient` — join/leave helpers

### ✅ Phase 6 — Skill Learning (YAML → Tool)
- [x] `skill-loader.ts` — parse YAML/JSON → `Tool` (http + agent handlers)
- [x] SDK `loadSkill()` / `defineSkill()` wrappers
- [x] `skills/search.yaml` example

### ✅ Phase 7 — OpenAI + Gemini Providers
- [x] `providers/openai.ts` — streaming, tool calling, API key + OAuth bearer
- [x] `providers/gemini.ts` — streaming, function calling, API key + OAuth token

### ✅ Phase 8 — Inter-Gateway Federation
- [x] `connections/peer.ts` — `PeerGatewayConnection` (GW_HELLO, GW_SYNC, GW_ROUTE, reconnect)
- [x] `router.ts` — cross-gateway routing via peer connections
- [x] `api/peers.ts` — `POST /api/peers` to register peer gateways

---

## Auth: OAuth / Subscription Support

All three LLM providers support both **API keys** and **OAuth tokens**:

```typescript
// API key (default)
provider: { type: 'anthropic', apiKey: process.env.ANTHROPIC_API_KEY }

// OAuth subscription token (Claude.ai, Copilot, etc.)
provider: { type: 'anthropic', oauthToken: process.env.ANTHROPIC_OAUTH_TOKEN }

// Or pass credential explicitly
provider: {
  type: 'openai',
  credential: { type: 'oauth', token: '...', refreshToken: '...', expiresAt: 1234567890 }
}
```

The `AuthCredential` type (in `packages/core/src/types.ts`) supports:
- `{ type: 'api_key', key: string }`
- `{ type: 'oauth', token: string, refreshToken?: string, expiresAt?: number }`
- `{ type: 'bearer', token: string }`

---

## Running

```bash
# Install dependencies
cd ~/Desktop/swarm && bun install

# Set env vars
cp .env.example .env
# edit .env — set ANTHROPIC_API_KEY or ANTHROPIC_OAUTH_TOKEN

# Run the demo (gateway + node + agent in one process)
bun run examples/hello-agent/start.ts

# Or run gateway separately
GATEWAY_SECRET=dev bun run packages/gateway/src/index.ts
```

---

## Monorepo Structure

```
swarm/
├── package.json               # Bun workspaces root
├── tsconfig.base.json
├── biome.json
├── PLAN.md                    # ← this file
├── .env.example
│
├── packages/
│   ├── core/                  # @swarm/core — shared types + protocol
│   ├── gateway/               # @swarm/gateway — gateway server (Hono + Bun WS)
│   ├── node/                  # @swarm/node — node client + agent runtime
│   └── sdk/                   # @swarm/sdk — high-level builder API
│
└── examples/
    └── hello-agent/           # Working end-to-end demo
```

---

## Next Steps (Future Work)

- [ ] Token refresh for OAuth credentials
- [ ] Rate limiting middleware in gateway
- [ ] Agent permission enforcement (check `Permission[]` before routing)
- [ ] Web UI for monitoring agents and routing table
- [ ] Docker Compose for multi-gateway federation demo
- [ ] Persistence: restore agent registrations after gateway restart
- [ ] Streaming `MSG_CHUNK` / `MSG_END` protocol for LLM stream forwarding
