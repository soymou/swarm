import { randomUUID } from "node:crypto";
import { MessageType } from "@swarm/core";
import { MemoryClient } from "./memory.js";
import { SessionClient } from "./session.js";
export class Node {
    nodeId;
    gatewayId = "";
    ws = null;
    config;
    agents = new Map();
    reconnectDelay;
    maxReconnectDelay;
    reconnectTimer = null;
    connected = false;
    pendingRegistrations = [];
    memory;
    session;
    constructor(cfg) {
        this.nodeId = cfg.nodeId ?? randomUUID();
        this.config = cfg;
        this.reconnectDelay = cfg.reconnectDelay ?? 1000;
        this.maxReconnectDelay = cfg.maxReconnectDelay ?? 30_000;
        this.memory = new MemoryClient(this);
        this.session = new SessionClient(this);
    }
    add(agent) {
        this.agents.set(agent.agentId, agent);
        agent.attachToNode(this);
        if (this.connected) {
            void this.registerAgent(agent);
        }
        else {
            this.pendingRegistrations.push(agent);
        }
    }
    async connect() {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error("Connection timeout")), 10_000);
            this.doConnect(() => {
                clearTimeout(timeout);
                resolve();
            });
        });
    }
    doConnect(onReady) {
        const wsUrl = this.config.gatewayUrl.replace(/^http/, "ws");
        const fullUrl = wsUrl.endsWith("/ws") ? wsUrl : `${wsUrl}/ws`;
        console.log(`[node:${this.nodeId}] Connecting to ${fullUrl}`);
        this.ws = new WebSocket(fullUrl);
        this.ws.onopen = () => {
            console.log(`[node:${this.nodeId}] WS connected, sending NODE_HELLO`);
            this.reconnectDelay = this.config.reconnectDelay ?? 1000;
            this.sendHello(onReady);
        };
        this.ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                this.handleMessage(msg);
            }
            catch (err) {
                console.error(`[node:${this.nodeId}] Parse error:`, err);
            }
        };
        this.ws.onclose = () => {
            this.connected = false;
            console.log(`[node:${this.nodeId}] WS closed, reconnecting in ${this.reconnectDelay}ms`);
            this.scheduleReconnect();
        };
        this.ws.onerror = (err) => {
            console.error(`[node:${this.nodeId}] WS error:`, err);
        };
    }
    scheduleReconnect() {
        if (this.reconnectTimer)
            return;
        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay);
            this.doConnect();
        }, this.reconnectDelay);
    }
    sendHello(onReady) {
        const id = randomUUID();
        this.send({
            id,
            type: MessageType.NODE_HELLO,
            from: { nodeId: this.nodeId },
            to: {},
            ts: Date.now(),
            payload: {
                apiKey: this.config.apiKey,
                nodeId: this.nodeId,
                metadata: this.config.metadata,
            },
        });
        // Store callback for when we get NODE_WELCOME
        this._onWelcomeCallback = onReady ?? null;
    }
    _onWelcomeCallback = null;
    send(msg) {
        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(msg));
        }
        else {
            console.warn(`[node:${this.nodeId}] Cannot send — WS not open`);
        }
    }
    handleMessage(msg) {
        switch (msg.type) {
            case MessageType.NODE_WELCOME:
                this.handleWelcome(msg);
                break;
            case MessageType.AGENT_REGISTERED:
                this.handleAgentRegistered(msg);
                break;
            case MessageType.AGENT_MSG:
                this.handleAgentMsg(msg);
                break;
            case MessageType.TOOL_RESULT:
                this.handleToolResult(msg);
                break;
            case MessageType.ROUTING_UPDATE:
                this.handleRoutingUpdate(msg);
                break;
            case MessageType.MEMORY_DATA:
                this.memory.handleResponse(msg);
                break;
            case MessageType.SESSION_JOINED:
                this.session.handleResponse(msg);
                break;
            case MessageType.PONG:
                break;
            case MessageType.ERROR:
                console.error(`[node:${this.nodeId}] Gateway error:`, msg.payload);
                break;
            default:
                console.warn(`[node:${this.nodeId}] Unknown message type: ${msg.type}`);
        }
    }
    async handleWelcome(msg) {
        this.gatewayId = msg.payload.gatewayId;
        this.connected = true;
        console.log(`[node:${this.nodeId}] Welcome from gateway ${this.gatewayId}`);
        // On reconnect: re-register all known agents.
        // On first connect: register agents added before connect() was called (pendingRegistrations).
        // Either way, iterating agents map covers both cases.
        this.pendingRegistrations = [];
        for (const agent of this.agents.values()) {
            await this.registerAgent(agent);
        }
        this._onWelcomeCallback?.();
        this._onWelcomeCallback = null;
    }
    async registerAgent(agent) {
        this.send({
            id: randomUUID(),
            type: MessageType.AGENT_REGISTER,
            from: { nodeId: this.nodeId },
            to: { gateway: this.gatewayId },
            ts: Date.now(),
            payload: {
                agentId: agent.agentId,
                name: agent.name,
                description: agent.description,
                permissions: agent.permissions,
                metadata: agent.metadata,
            },
        });
    }
    handleAgentRegistered(msg) {
        console.log(`[node:${this.nodeId}] Agent registered: ${msg.payload.agentId}`);
    }
    handleAgentMsg(msg) {
        const agentId = msg.to.agentId;
        if (!agentId)
            return;
        const agent = this.agents.get(agentId);
        if (agent) {
            agent.handleIncomingMessage(msg);
        }
    }
    handleToolResult(msg) {
        const agentId = msg.to.agentId;
        if (!agentId)
            return;
        const agent = this.agents.get(agentId);
        if (agent) {
            agent.handleToolResult(msg.payload.toolCallId, msg.payload.result);
        }
    }
    handleRoutingUpdate(msg) {
        // Could maintain a local routing cache here
        console.log(`[node:${this.nodeId}] Routing update: +${msg.payload.added.length} -${msg.payload.removed.length}`);
    }
    disconnect() {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        this.ws?.close();
    }
}
//# sourceMappingURL=node.js.map