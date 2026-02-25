import { readFileSync } from "node:fs";
import { skillToTool } from "@swarm/node";
import { parse } from "yaml";
export { skillToTool };
/** Load a skill from a YAML or JSON file path */
export function loadSkill(filePath) {
    const raw = readFileSync(filePath, "utf-8");
    const def = (filePath.endsWith(".json") ? JSON.parse(raw) : parse(raw));
    return skillToTool(def);
}
/** Define a skill inline (no file needed) */
export function defineSkill(def) {
    return skillToTool(def);
}
//# sourceMappingURL=skill.js.map