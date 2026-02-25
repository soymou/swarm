export async function createProvider(cfg) {
    switch (cfg.type) {
        case "anthropic": {
            const { AnthropicProvider } = await import("./anthropic.js");
            return new AnthropicProvider(cfg.credential, cfg.model, cfg.baseURL);
        }
        case "openai": {
            const { OpenAIProvider } = await import("./openai.js");
            return new OpenAIProvider(cfg.credential, cfg.model, cfg.baseURL);
        }
        case "gemini": {
            const { GeminiProvider } = await import("./gemini.js");
            return new GeminiProvider(cfg.credential, cfg.model, cfg.baseURL);
        }
        default:
            throw new Error(`Unknown provider type: ${cfg.type}`);
    }
}
//# sourceMappingURL=index.js.map