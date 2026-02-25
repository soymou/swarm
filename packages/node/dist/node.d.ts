import type { Message } from "@swarm/core";
import type { Agent } from "./agent.js";
import { MemoryClient } from "./memory.js";
import { SessionClient } from "./session.js";
export type NodeConfig = {
    nodeId?: string;
    gatewayUrl: string;
    apiKey: string;
    metadata?: Record<string, unknown>;
    reconnectDelay?: number;
    maxReconnectDelay?: number;
};
export declare class Node {
    readonly nodeId: string;
    gatewayId: string;
    private ws;
    private config;
    private agents;
    private reconnectDelay;
    private maxReconnectDelay;
    private reconnectTimer;
    private connected;
    private pendingRegistrations;
    readonly memory: MemoryClient;
    readonly session: SessionClient;
    constructor(cfg: NodeConfig);
    add(agent: Agent): void;
    connect(): Promise<void>;
    private doConnect;
    private scheduleReconnect;
    private sendHello;
    private _onWelcomeCallback;
    send(msg: Message): void;
    private handleMessage;
    private handleWelcome;
    private registerAgent;
    private handleAgentRegistered;
    private handleAgentMsg;
    private handleToolResult;
    private handleRoutingUpdate;
    disconnect(): void;
}
//# sourceMappingURL=node.d.ts.map