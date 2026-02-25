import { createAgent, tool } from "@swarm/sdk"
import { z } from "zod"

export async function makeAssistant() {
  return createAgent({
    name: "assistant",
    description: "A helpful assistant that can greet people",
    systemPrompt: `You are a helpful assistant. When asked to greet someone, use the greet tool.`,
    provider: {
      type: "anthropic",
      apiKey: process.env["ANTHROPIC_API_KEY"],
      oauthToken: process.env["ANTHROPIC_OAUTH_TOKEN"],
      model: "claude-haiku-4-5-20251001",
    },
    tools: [
      tool(
        "greet",
        "Greet someone by name",
        { name: z.string().describe("The name of the person to greet") },
        ({ name }) => `Hello, ${name}! Welcome to the swarm.`,
      ),
    ],
  })
}
