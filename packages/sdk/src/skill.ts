import { readFileSync } from "node:fs"
import type { SkillDefinition } from "@swarm/core"
import { skillToTool } from "@swarm/node"
import type { Tool } from "@swarm/node"
import { parse } from "yaml"

export { skillToTool }

/** Load a skill from a YAML or JSON file path */
export function loadSkill(filePath: string): Tool {
  const raw = readFileSync(filePath, "utf-8")
  const def = (filePath.endsWith(".json") ? JSON.parse(raw) : parse(raw)) as SkillDefinition
  return skillToTool(def)
}

/** Define a skill inline (no file needed) */
export function defineSkill(def: SkillDefinition): Tool {
  return skillToTool(def)
}
