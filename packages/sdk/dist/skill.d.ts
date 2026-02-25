import type { SkillDefinition } from "@swarm/core";
import { skillToTool } from "@swarm/node";
import type { Tool } from "@swarm/node";
export { skillToTool };
/** Load a skill from a YAML or JSON file path */
export declare function loadSkill(filePath: string): Tool;
/** Define a skill inline (no file needed) */
export declare function defineSkill(def: SkillDefinition): Tool;
//# sourceMappingURL=skill.d.ts.map