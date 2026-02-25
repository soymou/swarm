import type { AgentMsgPayload, Message, Permission } from "@swarm/core";
import type { Node } from "./node.js";
import type { LLMProvider } from "./providers/index.js";
import type { Tool } from "./tool.js";
export type AgentOptions = {
    agentId?: string;
    name: string;
    description?: string;
    systemPrompt?: string;
    provider: LLMProvider;
    tools?: Tool[];
    permissions?: Permission[];
    metadata?: Record<string, unknown>;
    maxToolRounds?: number;
};
export declare class Agent {
    readonly agentId: string;
    readonly name: string;
    readonly description: string;
    readonly systemPrompt: string;
    readonly permissions: Permission[];
    readonly metadata: Record<string, unknown>;
    readonly tools: Tool[];
    private provider;
    private node;
    private messageHistory;
    private pendingReplies;
    private pendingToolCalls;
    private maxToolRounds;
    constructor(opts: AgentOptions);
    /** Called by Node after connection to set the parent node */
    attachToNode(node: Node): void;
    /** Send a direct chat message and await the reply */
    chat(content: string): Promise<string>;
    /** Handle an incoming AGENT_MSG from another agent */
    handleIncomingMessage(msg: Message<AgentMsgPayload>): void;
    /** Handle TOOL_RESULT from gateway (for cross-agent tool invocations) */
    handleToolResult(toolCallId: string, result: unknown): void;
    /** Send a message to another agent and await reply */
    sendMessage(toAgentId: string, content: string): Promise<string>;
    private runLLMLoop;
    private executeTool;
}
//# sourceMappingURL=agent.d.ts.map