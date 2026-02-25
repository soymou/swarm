import type { JSONSchema } from "@swarm/core";
export type ToolContext = {
    agentId: string;
    nodeId: string;
    sessionId?: string;
};
export type Tool = {
    name: string;
    description: string;
    parameters: JSONSchema;
    execute: (params: unknown, ctx: ToolContext) => Promise<unknown>;
};
/** HTTP tool executor — POSTs params to a URL and returns the response */
export declare function httpTool(name: string, description: string, parameters: JSONSchema, url: string, method?: string, headers?: Record<string, string>): Tool;
//# sourceMappingURL=tool.d.ts.map