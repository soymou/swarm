/** Convert a SkillDefinition's parameters to a JSON Schema object */
export function skillParamsToJsonSchema(params) {
    const properties = {};
    const required = [];
    for (const [name, def] of Object.entries(params)) {
        properties[name] = {
            type: def.type,
            description: def.description,
            default: def.default,
            enum: def.enum,
        };
        if (def.required !== false && def.default === undefined) {
            required.push(name);
        }
    }
    return {
        type: "object",
        properties,
        required: required.length > 0 ? required : undefined,
    };
}
//# sourceMappingURL=skill.js.map