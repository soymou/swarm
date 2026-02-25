import { z } from "zod";
/** Convert a Zod schema to a JSON Schema object */
function zodToJsonSchema(shape) {
    const properties = {};
    const required = [];
    for (const [key, zodType] of Object.entries(shape)) {
        const schema = zodTypeToJsonSchema(zodType);
        properties[key] = schema;
        if (!(zodType instanceof z.ZodOptional) && !(zodType instanceof z.ZodDefault)) {
            required.push(key);
        }
    }
    return {
        type: "object",
        properties,
        required: required.length > 0 ? required : undefined,
    };
}
function zodTypeToJsonSchema(zodType) {
    if (zodType instanceof z.ZodString)
        return { type: "string", description: zodType.description };
    if (zodType instanceof z.ZodNumber)
        return { type: "number", description: zodType.description };
    if (zodType instanceof z.ZodBoolean)
        return { type: "boolean", description: zodType.description };
    if (zodType instanceof z.ZodOptional)
        return zodTypeToJsonSchema(zodType.unwrap());
    if (zodType instanceof z.ZodDefault)
        return zodTypeToJsonSchema(zodType._def.innerType);
    if (zodType instanceof z.ZodArray) {
        return {
            type: "array",
            items: zodTypeToJsonSchema(zodType.element),
            description: zodType.description,
        };
    }
    if (zodType instanceof z.ZodEnum) {
        return { type: "string", enum: zodType.options, description: zodType.description };
    }
    if (zodType instanceof z.ZodObject) {
        return zodToJsonSchema(zodType.shape);
    }
    return { type: "string" };
}
/**
 * Fluent tool builder helper.
 *
 * @example
 * tool('greet', 'Greet someone', { name: z.string() }, ({ name }) => `Hello, ${name}!`)
 */
export function tool(name, description, schema, fn) {
    const jsonSchema = zodToJsonSchema(schema);
    const zodSchema = z.object(schema);
    return {
        name,
        description,
        parameters: jsonSchema,
        execute: async (rawParams, ctx) => {
            const parsed = zodSchema.parse(rawParams);
            return fn(parsed, ctx);
        },
    };
}
//# sourceMappingURL=tool-builder.js.map