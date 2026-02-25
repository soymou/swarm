import type { AuthCredential } from "@swarm/core"
import { Agent, type AgentOptions } from "@swarm/node"
import type { ProviderConfig } from "@swarm/node"
import { createProvider } from "@swarm/node"

export type CreateAgentOptions = Omit<AgentOptions, "provider"> & {
  provider:
    | ProviderConfig
    | {
        type: "anthropic"
        apiKey?: string
        oauthToken?: string
        model?: string
      }
    | {
        type: "openai"
        apiKey?: string
        oauthToken?: string
        model?: string
        baseURL?: string
      }
    | {
        type: "gemini"
        apiKey?: string
        oauthToken?: string
        model?: string
      }
}

function resolveCredential(cfg: { apiKey?: string; oauthToken?: string }): AuthCredential {
  if (cfg.oauthToken) return { type: "oauth", token: cfg.oauthToken }
  if (cfg.apiKey) return { type: "api_key", key: cfg.apiKey }
  throw new Error("No credential provided — set apiKey or oauthToken")
}

export async function createAgent(opts: CreateAgentOptions): Promise<Agent> {
  const { provider: providerCfg, ...agentOpts } = opts

  let cfg: ProviderConfig

  if ("credential" in providerCfg) {
    cfg = providerCfg as ProviderConfig
  } else {
    const credential = resolveCredential(providerCfg)
    cfg = { ...providerCfg, credential } as ProviderConfig
  }

  const provider = await createProvider(cfg)
  return new Agent({ ...agentOpts, provider })
}
