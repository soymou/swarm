import type { AuthCredential, LLMChunk, LLMMessage, ToolSpec } from "@swarm/core"

export interface LLMProvider {
  complete(messages: LLMMessage[], tools: ToolSpec[]): AsyncIterable<LLMChunk>
}

export type ProviderConfig =
  | {
      type: "anthropic"
      credential: AuthCredential
      model?: string
      baseURL?: string
    }
  | {
      type: "openai"
      credential: AuthCredential
      model?: string
      baseURL?: string
    }
  | {
      type: "gemini"
      credential: AuthCredential
      model?: string
      baseURL?: string
    }

export async function createProvider(cfg: ProviderConfig): Promise<LLMProvider> {
  switch (cfg.type) {
    case "anthropic": {
      const { AnthropicProvider } = await import("./anthropic.js")
      return new AnthropicProvider(cfg.credential, cfg.model, cfg.baseURL)
    }
    case "openai": {
      const { OpenAIProvider } = await import("./openai.js")
      return new OpenAIProvider(cfg.credential, cfg.model, cfg.baseURL)
    }
    case "gemini": {
      const { GeminiProvider } = await import("./gemini.js")
      return new GeminiProvider(cfg.credential, cfg.model, cfg.baseURL)
    }
    default:
      throw new Error(`Unknown provider type: ${(cfg as ProviderConfig).type}`)
  }
}
