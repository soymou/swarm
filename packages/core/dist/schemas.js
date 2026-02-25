import { z } from "zod";
import { ErrorCode, MessageType } from "./constants.js";
export const AddressSchema = z.object({
    gateway: z.string().optional(),
    nodeId: z.string().optional(),
    agentId: z.string().optional(),
    sessionId: z.string().optional(),
});
export const MessageSchema = z.object({
    id: z.string().uuid(),
    type: z.nativeEnum(MessageType),
    from: AddressSchema,
    to: AddressSchema,
    ts: z.number().int().positive(),
    replyTo: z.string().uuid().optional(),
    payload: z.unknown(),
});
export const PermissionSchema = z.object({
    resource: z.string().regex(/^(session:|memory:|agent:).+/),
    access: z.enum(["r", "rw", "invoke"]),
});
export const NodeHelloPayloadSchema = z.object({
    apiKey: z.string().min(1),
    nodeId: z.string().min(1),
    metadata: z.record(z.unknown()).optional(),
});
export const AgentRegisterPayloadSchema = z.object({
    agentId: z.string().min(1),
    name: z.string().min(1),
    description: z.string().optional(),
    permissions: z.array(PermissionSchema),
    metadata: z.record(z.unknown()).optional(),
});
export const AgentMsgPayloadSchema = z.object({
    content: z.string(),
    contentType: z.enum(["text", "json"]).optional().default("text"),
    streaming: z.boolean().optional().default(false),
});
export const ToolResultPayloadSchema = z.object({
    toolCallId: z.string(),
    result: z.unknown(),
    error: z.string().optional(),
});
export const MemoryReadPayloadSchema = z.object({
    namespace: z.string().min(1),
    key: z.string().min(1),
});
export const MemoryWritePayloadSchema = z.object({
    namespace: z.string().min(1),
    key: z.string().min(1),
    value: z.union([z.string(), z.instanceof(Uint8Array)]),
    permissions: z
        .array(z.object({
        agentId: z.string(),
        access: z.enum(["r", "rw"]),
    }))
        .optional(),
});
export const SessionJoinPayloadSchema = z.object({
    sessionId: z.string().min(1),
    agentId: z.string().min(1),
});
export const SessionLeavePayloadSchema = z.object({
    sessionId: z.string().min(1),
    agentId: z.string().min(1),
});
export const ErrorPayloadSchema = z.object({
    code: z.nativeEnum(ErrorCode),
    message: z.string(),
    requestId: z.string().optional(),
});
export const GwHelloPayloadSchema = z.object({
    gatewayId: z.string(),
    peerUrl: z.string().url(),
    agents: z.array(z.object({
        agentId: z.string(),
        nodeId: z.string(),
        gatewayId: z.string(),
    })),
});
export function parseMessage(raw) {
    return MessageSchema.parse(raw);
}
export function safeParseMessage(raw) {
    return MessageSchema.safeParse(raw);
}
//# sourceMappingURL=schemas.js.map