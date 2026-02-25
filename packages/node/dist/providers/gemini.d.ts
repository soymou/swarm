import type { AuthCredential, LLMChunk, LLMMessage, ToolSpec } from "@swarm/core";
import type { LLMProvider } from "./index.js";
export declare class GeminiProvider implements LLMProvider {
    private genAI;
    private model;
    constructor(credential: AuthCredential, model?: string, _baseURL?: string);
    complete(messages: LLMMessage[], tools: ToolSpec[]): AsyncIterable<LLMChunk>;
}
//# sourceMappingURL=gemini.d.ts.map