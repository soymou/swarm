import type { AuthCredential, LLMChunk, LLMMessage, ToolSpec } from "@swarm/core";
export interface LLMProvider {
    complete(messages: LLMMessage[], tools: ToolSpec[]): AsyncIterable<LLMChunk>;
}
export type ProviderConfig = {
    type: "anthropic";
    credential: AuthCredential;
    model?: string;
    baseURL?: string;
} | {
    type: "openai";
    credential: AuthCredential;
    model?: string;
    baseURL?: string;
} | {
    type: "gemini";
    credential: AuthCredential;
    model?: string;
    baseURL?: string;
};
export declare function createProvider(cfg: ProviderConfig): Promise<LLMProvider>;
//# sourceMappingURL=index.d.ts.map