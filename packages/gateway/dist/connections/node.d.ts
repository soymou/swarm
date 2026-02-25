import type { Message } from "@swarm/core";
import { ErrorCode } from "@swarm/core";
import type { ServerWebSocket } from "bun";
import type { Gateway } from "../gateway.js";
export type NodeWsData = {
    nodeId: string | null;
    sessionToken: string | null;
};
export declare class NodeConnection {
    readonly ws: ServerWebSocket<NodeWsData>;
    private gateway;
    nodeId: string | null;
    constructor(ws: ServerWebSocket<NodeWsData>, gateway: Gateway);
    send(msg: Message): void;
    sendError(code: ErrorCode, message: string, replyTo?: string): void;
    handleMessage(raw: string): void;
    private handleNodeHello;
    private handleAgentRegister;
    private handleAgentMsg;
    private handleToolResult;
    private handleSessionJoin;
    private handleSessionLeave;
    private handleMemoryRead;
    private handleMemoryWrite;
    private handlePing;
    onClose(): void;
}
//# sourceMappingURL=node.d.ts.map