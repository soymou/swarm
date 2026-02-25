import { readFileSync } from "node:fs"
import type { SkillDefinition } from "@swarm/core"
import { skillParamsToJsonSchema } from "@swarm/core"
import { parse } from "yaml"
import { httpTool } from "./tool.js"
import type { Tool } from "./tool.js"

export function loadSkillFromFile(filePath: string): Tool {
  const raw = readFileSync(filePath, "utf-8")
  const def = parse(raw) as SkillDefinition
  return skillToTool(def)
}

export function skillToTool(def: SkillDefinition): Tool {
  const schema = skillParamsToJsonSchema(def.parameters)

  if (def.handler.type === "http") {
    const { url, method = "POST", headers = {} } = def.handler
    return httpTool(def.name, def.description, schema, url, method, headers)
  }

  if (def.handler.type === "agent") {
    const targetAgentId = def.handler.agentId
    return {
      name: def.name,
      description: def.description,
      parameters: schema,
      execute: async (params, ctx) => {
        // Agent-type skill: message is dispatched by the agent's sendMessage
        // The caller (agent) must handle this via sendMessage
        return `[agent:${targetAgentId}] ${JSON.stringify(params)}`
      },
    }
  }

  throw new Error(`Unknown skill handler type: ${(def.handler as { type: string }).type}`)
}
