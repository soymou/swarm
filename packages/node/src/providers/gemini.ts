import { type Content, type FunctionDeclaration, GoogleGenerativeAI } from "@google/generative-ai"
import type { AuthCredential, LLMChunk, LLMMessage, ToolSpec } from "@swarm/core"
import type { LLMProvider } from "./index.js"

export class GeminiProvider implements LLMProvider {
  private genAI: GoogleGenerativeAI
  private model: string

  constructor(credential: AuthCredential, model = "gemini-1.5-flash", _baseURL?: string) {
    this.model = model
    this.genAI = new GoogleGenerativeAI(
      credential.type === "api_key" ? credential.key : credential.token,
    )
  }

  async *complete(messages: LLMMessage[], tools: ToolSpec[]): AsyncIterable<LLMChunk> {
    const generativeModel = this.genAI.getGenerativeModel({
      model: this.model,
    })

    const systemInstruction = messages
      .filter((m) => m.role === "system")
      .map((m) => m.content)
      .join("\n")

    const chatMessages = messages.filter((m) => m.role !== "system")

    const history: Content[] = []
    const lastMessage = chatMessages[chatMessages.length - 1]

    for (const msg of chatMessages.slice(0, -1)) {
      history.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      })
    }

    const functionDeclarations: FunctionDeclaration[] = tools.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: t.parameters as any,
    }))

    const chat = generativeModel.startChat({
      history,
      systemInstruction: systemInstruction || undefined,
      tools: (functionDeclarations.length > 0 ? [{ functionDeclarations }] : undefined) as any,
    })

    const result = await chat.sendMessageStream(lastMessage?.content ?? "")

    for await (const chunk of result.stream) {
      const text = chunk.text()
      if (text) yield { type: "text", text }

      const calls = chunk.functionCalls()
      if (calls) {
        for (const call of calls) {
          yield {
            type: "tool_call",
            id: `${call.name}-${Date.now()}`,
            name: call.name,
            parameters: call.args as Record<string, unknown>,
          }
        }
      }
    }

    yield { type: "done", stopReason: "stop" }
  }
}
