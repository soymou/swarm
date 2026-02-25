import { z } from "zod";
import { ErrorCode, MessageType } from "./constants.js";
export declare const AddressSchema: z.ZodObject<{
    gateway: z.ZodOptional<z.ZodString>;
    nodeId: z.ZodOptional<z.ZodString>;
    agentId: z.ZodOptional<z.ZodString>;
    sessionId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    gateway?: string | undefined;
    nodeId?: string | undefined;
    agentId?: string | undefined;
    sessionId?: string | undefined;
}, {
    gateway?: string | undefined;
    nodeId?: string | undefined;
    agentId?: string | undefined;
    sessionId?: string | undefined;
}>;
export declare const MessageSchema: z.ZodObject<{
    id: z.ZodString;
    type: z.ZodNativeEnum<typeof MessageType>;
    from: z.ZodObject<{
        gateway: z.ZodOptional<z.ZodString>;
        nodeId: z.ZodOptional<z.ZodString>;
        agentId: z.ZodOptional<z.ZodString>;
        sessionId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    }, {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    }>;
    to: z.ZodObject<{
        gateway: z.ZodOptional<z.ZodString>;
        nodeId: z.ZodOptional<z.ZodString>;
        agentId: z.ZodOptional<z.ZodString>;
        sessionId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    }, {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    }>;
    ts: z.ZodNumber;
    replyTo: z.ZodOptional<z.ZodString>;
    payload: z.ZodUnknown;
}, "strip", z.ZodTypeAny, {
    type: MessageType;
    id: string;
    from: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    to: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    ts: number;
    replyTo?: string | undefined;
    payload?: unknown;
}, {
    type: MessageType;
    id: string;
    from: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    to: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    ts: number;
    replyTo?: string | undefined;
    payload?: unknown;
}>;
export declare const PermissionSchema: z.ZodObject<{
    resource: z.ZodString;
    access: z.ZodEnum<["r", "rw", "invoke"]>;
}, "strip", z.ZodTypeAny, {
    resource: string;
    access: "r" | "rw" | "invoke";
}, {
    resource: string;
    access: "r" | "rw" | "invoke";
}>;
export declare const NodeHelloPayloadSchema: z.ZodObject<{
    apiKey: z.ZodString;
    nodeId: z.ZodString;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    nodeId: string;
    apiKey: string;
    metadata?: Record<string, unknown> | undefined;
}, {
    nodeId: string;
    apiKey: string;
    metadata?: Record<string, unknown> | undefined;
}>;
export declare const AgentRegisterPayloadSchema: z.ZodObject<{
    agentId: z.ZodString;
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    permissions: z.ZodArray<z.ZodObject<{
        resource: z.ZodString;
        access: z.ZodEnum<["r", "rw", "invoke"]>;
    }, "strip", z.ZodTypeAny, {
        resource: string;
        access: "r" | "rw" | "invoke";
    }, {
        resource: string;
        access: "r" | "rw" | "invoke";
    }>, "many">;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    agentId: string;
    name: string;
    permissions: {
        resource: string;
        access: "r" | "rw" | "invoke";
    }[];
    description?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}, {
    agentId: string;
    name: string;
    permissions: {
        resource: string;
        access: "r" | "rw" | "invoke";
    }[];
    description?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}>;
export declare const AgentMsgPayloadSchema: z.ZodObject<{
    content: z.ZodString;
    contentType: z.ZodDefault<z.ZodOptional<z.ZodEnum<["text", "json"]>>>;
    streaming: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    content: string;
    contentType: "text" | "json";
    streaming: boolean;
}, {
    content: string;
    contentType?: "text" | "json" | undefined;
    streaming?: boolean | undefined;
}>;
export declare const ToolResultPayloadSchema: z.ZodObject<{
    toolCallId: z.ZodString;
    result: z.ZodUnknown;
    error: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    toolCallId: string;
    result?: unknown;
    error?: string | undefined;
}, {
    toolCallId: string;
    result?: unknown;
    error?: string | undefined;
}>;
export declare const MemoryReadPayloadSchema: z.ZodObject<{
    namespace: z.ZodString;
    key: z.ZodString;
}, "strip", z.ZodTypeAny, {
    namespace: string;
    key: string;
}, {
    namespace: string;
    key: string;
}>;
export declare const MemoryWritePayloadSchema: z.ZodObject<{
    namespace: z.ZodString;
    key: z.ZodString;
    value: z.ZodUnion<[z.ZodString, z.ZodType<Uint8Array<ArrayBuffer>, z.ZodTypeDef, Uint8Array<ArrayBuffer>>]>;
    permissions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        agentId: z.ZodString;
        access: z.ZodEnum<["r", "rw"]>;
    }, "strip", z.ZodTypeAny, {
        agentId: string;
        access: "r" | "rw";
    }, {
        agentId: string;
        access: "r" | "rw";
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    value: string | Uint8Array<ArrayBuffer>;
    namespace: string;
    key: string;
    permissions?: {
        agentId: string;
        access: "r" | "rw";
    }[] | undefined;
}, {
    value: string | Uint8Array<ArrayBuffer>;
    namespace: string;
    key: string;
    permissions?: {
        agentId: string;
        access: "r" | "rw";
    }[] | undefined;
}>;
export declare const SessionJoinPayloadSchema: z.ZodObject<{
    sessionId: z.ZodString;
    agentId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    agentId: string;
    sessionId: string;
}, {
    agentId: string;
    sessionId: string;
}>;
export declare const SessionLeavePayloadSchema: z.ZodObject<{
    sessionId: z.ZodString;
    agentId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    agentId: string;
    sessionId: string;
}, {
    agentId: string;
    sessionId: string;
}>;
export declare const ErrorPayloadSchema: z.ZodObject<{
    code: z.ZodNativeEnum<typeof ErrorCode>;
    message: z.ZodString;
    requestId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    code: ErrorCode;
    message: string;
    requestId?: string | undefined;
}, {
    code: ErrorCode;
    message: string;
    requestId?: string | undefined;
}>;
export declare const GwHelloPayloadSchema: z.ZodObject<{
    gatewayId: z.ZodString;
    peerUrl: z.ZodString;
    agents: z.ZodArray<z.ZodObject<{
        agentId: z.ZodString;
        nodeId: z.ZodString;
        gatewayId: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        nodeId: string;
        agentId: string;
        gatewayId: string;
    }, {
        nodeId: string;
        agentId: string;
        gatewayId: string;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    gatewayId: string;
    peerUrl: string;
    agents: {
        nodeId: string;
        agentId: string;
        gatewayId: string;
    }[];
}, {
    gatewayId: string;
    peerUrl: string;
    agents: {
        nodeId: string;
        agentId: string;
        gatewayId: string;
    }[];
}>;
export declare function parseMessage(raw: unknown): {
    type: MessageType;
    id: string;
    from: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    to: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    ts: number;
    replyTo?: string | undefined;
    payload?: unknown;
};
export declare function safeParseMessage(raw: unknown): z.SafeParseReturnType<{
    type: MessageType;
    id: string;
    from: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    to: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    ts: number;
    replyTo?: string | undefined;
    payload?: unknown;
}, {
    type: MessageType;
    id: string;
    from: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    to: {
        gateway?: string | undefined;
        nodeId?: string | undefined;
        agentId?: string | undefined;
        sessionId?: string | undefined;
    };
    ts: number;
    replyTo?: string | undefined;
    payload?: unknown;
}>;
//# sourceMappingURL=schemas.d.ts.map