import { GoogleGenerativeAI } from "@google/generative-ai";
export class GeminiProvider {
    genAI;
    model;
    constructor(credential, model = "gemini-1.5-flash", _baseURL) {
        this.model = model;
        this.genAI = new GoogleGenerativeAI(credential.type === "api_key" ? credential.key : credential.token);
    }
    async *complete(messages, tools) {
        const generativeModel = this.genAI.getGenerativeModel({
            model: this.model,
        });
        const systemInstruction = messages
            .filter((m) => m.role === "system")
            .map((m) => m.content)
            .join("\n");
        const chatMessages = messages.filter((m) => m.role !== "system");
        const history = [];
        const lastMessage = chatMessages[chatMessages.length - 1];
        for (const msg of chatMessages.slice(0, -1)) {
            history.push({
                role: msg.role === "assistant" ? "model" : "user",
                parts: [{ text: msg.content }],
            });
        }
        const functionDeclarations = tools.map((t) => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters,
        }));
        const chat = generativeModel.startChat({
            history,
            systemInstruction: systemInstruction || undefined,
            tools: (functionDeclarations.length > 0 ? [{ functionDeclarations }] : undefined),
        });
        const result = await chat.sendMessageStream(lastMessage?.content ?? "");
        for await (const chunk of result.stream) {
            const text = chunk.text();
            if (text)
                yield { type: "text", text };
            const calls = chunk.functionCalls();
            if (calls) {
                for (const call of calls) {
                    yield {
                        type: "tool_call",
                        id: `${call.name}-${Date.now()}`,
                        name: call.name,
                        parameters: call.args,
                    };
                }
            }
        }
        yield { type: "done", stopReason: "stop" };
    }
}
//# sourceMappingURL=gemini.js.map