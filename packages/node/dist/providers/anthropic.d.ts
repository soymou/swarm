import type { AuthCredential, LLMChunk, LLMMessage, ToolSpec } from "@swarm/core";
import type { LLMProvider } from "./index.js";
export declare class AnthropicProvider implements LLMProvider {
    private client;
    private model;
    constructor(credential: AuthCredential, model?: string, baseURL?: string);
    complete(messages: LLMMessage[], tools: ToolSpec[]): AsyncIterable<LLMChunk>;
}
//# sourceMappingURL=anthropic.d.ts.map