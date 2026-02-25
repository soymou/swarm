import type { Tool, ToolContext } from "@swarm/node";
import { z } from "zod";
type ZodSchemaToParams<T extends z.ZodRawShape> = z.infer<z.ZodObject<T>>;
/**
 * Fluent tool builder helper.
 *
 * @example
 * tool('greet', 'Greet someone', { name: z.string() }, ({ name }) => `Hello, ${name}!`)
 */
export declare function tool<T extends z.ZodRawShape>(name: string, description: string, schema: T, fn: (params: ZodSchemaToParams<T>, ctx: ToolContext) => Promise<unknown> | unknown): Tool;
export {};
//# sourceMappingURL=tool-builder.d.ts.map