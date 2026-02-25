import { Agent, type AgentOptions } from "@swarm/node";
import type { ProviderConfig } from "@swarm/node";
export type CreateAgentOptions = Omit<AgentOptions, "provider"> & {
    provider: ProviderConfig | {
        type: "anthropic";
        apiKey?: string;
        oauthToken?: string;
        model?: string;
    } | {
        type: "openai";
        apiKey?: string;
        oauthToken?: string;
        model?: string;
        baseURL?: string;
    } | {
        type: "gemini";
        apiKey?: string;
        oauthToken?: string;
        model?: string;
    };
};
export declare function createAgent(opts: CreateAgentOptions): Promise<Agent>;
//# sourceMappingURL=create-agent.d.ts.map