import type { JSONSchema } from "./types.js";
export type SkillHandler = {
    type: "http";
    url: string;
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    headers?: Record<string, string>;
} | {
    type: "agent";
    agentId: string;
};
export type SkillDefinition = {
    name: string;
    description: string;
    parameters: Record<string, SkillParameterDef>;
    handler: SkillHandler;
};
export type SkillParameterDef = {
    type: "string" | "number" | "boolean" | "array" | "object";
    description?: string;
    default?: unknown;
    required?: boolean;
    enum?: unknown[];
};
/** Convert a SkillDefinition's parameters to a JSON Schema object */
export declare function skillParamsToJsonSchema(params: Record<string, SkillParameterDef>): JSONSchema;
//# sourceMappingURL=skill.d.ts.map