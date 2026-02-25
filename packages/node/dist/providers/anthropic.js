import Anthropic from "@anthropic-ai/sdk";
export class AnthropicProvider {
    client;
    model;
    constructor(credential, model = "claude-sonnet-4-6", baseURL) {
        this.model = model;
        const opts = {
            apiKey: credential.type === "api_key" ? credential.key : credential.token,
            baseURL
        };
        this.client = new Anthropic(opts);
    }
    async *complete(messages, tools) {
        const systemMessages = messages.filter((m) => m.role === "system");
        const chatMessages = messages.filter((m) => m.role !== "system");
        const anthropicMessages = chatMessages.map((m) => {
            if (m.role === "tool") {
                return {
                    role: "user",
                    content: [
                        {
                            type: "tool_result",
                            tool_use_id: m.toolCallId,
                            content: m.content,
                        },
                    ],
                };
            }
            return {
                role: m.role,
                content: m.content,
            };
        });
        const anthropicTools = tools.map((t) => ({
            name: t.name,
            description: t.description,
            input_schema: t.parameters,
        }));
        const stream = this.client.messages.stream({
            model: this.model,
            max_tokens: 8096,
            system: systemMessages.map((m) => m.content).join("\n"),
            messages: anthropicMessages,
            tools: anthropicTools.length > 0 ? anthropicTools : undefined,
        });
        for await (const event of stream) {
            if (event.type === "content_block_delta") {
                if (event.delta.type === "text_delta") {
                    yield { type: "text", text: event.delta.text };
                }
                else if (event.delta.type === "input_json_delta") {
                    // Tool input streaming — we buffer and emit on stop
                }
            }
            else if (event.type === "content_block_start") {
                if (event.content_block.type === "tool_use") {
                    // Will be emitted as complete block on stop
                }
            }
            else if (event.type === "message_stop") {
                // Emit all tool calls from the final message
                const finalMessage = await stream.finalMessage();
                for (const block of finalMessage.content) {
                    if (block.type === "tool_use") {
                        yield {
                            type: "tool_call",
                            id: block.id,
                            name: block.name,
                            parameters: block.input,
                        };
                    }
                }
                yield { type: "done", stopReason: finalMessage.stop_reason ?? "end_turn" };
            }
        }
    }
}
//# sourceMappingURL=anthropic.js.map