import { randomUUID } from "node:crypto";
import { ErrorCode, MessageType } from "@swarm/core";
import { generateSessionToken, validateApiKey } from "../auth.js";
export class NodeConnection {
    ws;
    gateway;
    nodeId = null;
    constructor(ws, gateway) {
        this.ws = ws;
        this.gateway = gateway;
    }
    send(msg) {
        this.ws.send(JSON.stringify(msg));
    }
    sendError(code, message, replyTo) {
        this.send({
            id: randomUUID(),
            type: MessageType.ERROR,
            from: { gateway: this.gateway.id },
            to: {},
            ts: Date.now(),
            replyTo,
            payload: { code, message },
        });
    }
    handleMessage(raw) {
        let msg;
        try {
            msg = JSON.parse(raw);
        }
        catch {
            this.sendError(ErrorCode.INVALID_MESSAGE, "JSON parse error");
            return;
        }
        switch (msg.type) {
            case MessageType.NODE_HELLO:
                this.handleNodeHello(msg);
                break;
            case MessageType.AGENT_REGISTER:
                this.handleAgentRegister(msg);
                break;
            case MessageType.AGENT_MSG:
                this.handleAgentMsg(msg);
                break;
            case MessageType.TOOL_RESULT:
                this.handleToolResult(msg);
                break;
            case MessageType.SESSION_JOIN:
                this.handleSessionJoin(msg);
                break;
            case MessageType.SESSION_LEAVE:
                this.handleSessionLeave(msg);
                break;
            case MessageType.MEMORY_READ:
                this.handleMemoryRead(msg);
                break;
            case MessageType.MEMORY_WRITE:
                this.handleMemoryWrite(msg);
                break;
            case MessageType.PING:
                this.handlePing(msg);
                break;
            default:
                this.sendError(ErrorCode.INVALID_MESSAGE, `Unknown message type: ${msg.type}`, msg.id);
        }
    }
    handleNodeHello(msg) {
        const { apiKey, nodeId } = msg.payload;
        const registeredNodeId = validateApiKey(apiKey);
        if (!registeredNodeId) {
            this.sendError(ErrorCode.UNAUTHORIZED, "Invalid API key", msg.id);
            this.ws.close(1008, "Unauthorized");
            return;
        }
        this.nodeId = registeredNodeId;
        this.ws.data.nodeId = registeredNodeId;
        const sessionToken = generateSessionToken(registeredNodeId);
        this.ws.data.sessionToken = sessionToken;
        this.gateway.registerNode(registeredNodeId, this);
        const routingTable = this.gateway.getRoutingTable();
        this.send({
            id: randomUUID(),
            type: MessageType.NODE_WELCOME,
            from: { gateway: this.gateway.id },
            to: { nodeId: registeredNodeId },
            ts: Date.now(),
            replyTo: msg.id,
            payload: {
                sessionToken,
                gatewayId: this.gateway.id,
                routingTable,
            },
        });
        console.log(`[gateway] Node connected: ${registeredNodeId}`);
    }
    handleAgentRegister(msg) {
        if (!this.nodeId) {
            this.sendError(ErrorCode.UNAUTHORIZED, "Node not authenticated", msg.id);
            return;
        }
        const { agentId, name, description, permissions, metadata } = msg.payload;
        this.gateway.registerAgent({
            agentId,
            nodeId: this.nodeId,
            name,
            description,
            permissions: permissions ?? [],
            metadata,
        });
        this.send({
            id: randomUUID(),
            type: MessageType.AGENT_REGISTERED,
            from: { gateway: this.gateway.id },
            to: { nodeId: this.nodeId },
            ts: Date.now(),
            replyTo: msg.id,
            payload: {
                agentId,
                address: { gateway: this.gateway.id, nodeId: this.nodeId, agentId },
            },
        });
        // Broadcast routing update to all other nodes
        this.gateway.broadcastRoutingUpdate([{ agentId, nodeId: this.nodeId, gatewayId: this.gateway.id }], [], this.nodeId);
        console.log(`[gateway] Agent registered: ${agentId} on node ${this.nodeId}`);
    }
    handleAgentMsg(msg) {
        if (!this.nodeId) {
            this.sendError(ErrorCode.UNAUTHORIZED, "Node not authenticated", msg.id);
            return;
        }
        this.gateway.routeMessage(msg, this.nodeId);
    }
    handleToolResult(msg) {
        if (!this.nodeId)
            return;
        // Route tool result back to the agent that invoked the tool
        this.gateway.routeMessage(msg, this.nodeId);
    }
    handleSessionJoin(msg) {
        if (!this.nodeId)
            return;
        this.gateway.sessions.join(msg.payload.sessionId, msg.payload.agentId, this, msg.id);
    }
    handleSessionLeave(msg) {
        if (!this.nodeId)
            return;
        this.gateway.sessions.leave(msg.payload.sessionId, msg.payload.agentId);
        this.send({
            id: randomUUID(),
            type: MessageType.SESSION_LEFT,
            from: { gateway: this.gateway.id },
            to: { nodeId: this.nodeId },
            ts: Date.now(),
            replyTo: msg.id,
            payload: { sessionId: msg.payload.sessionId },
        });
    }
    handleMemoryRead(msg) {
        if (!this.nodeId)
            return;
        this.gateway.memory.read(msg.payload.namespace, msg.payload.key, this, msg.id);
    }
    handleMemoryWrite(msg) {
        if (!this.nodeId)
            return;
        this.gateway.memory.write(msg.payload, this, msg.id);
    }
    handlePing(msg) {
        this.send({
            id: randomUUID(),
            type: MessageType.PONG,
            from: { gateway: this.gateway.id },
            to: msg.from,
            ts: Date.now(),
            replyTo: msg.id,
            payload: {},
        });
    }
    onClose() {
        if (this.nodeId) {
            const removedAgents = this.gateway.unregisterNode(this.nodeId);
            if (removedAgents.length > 0) {
                this.gateway.broadcastRoutingUpdate([], removedAgents, this.nodeId);
            }
            console.log(`[gateway] Node disconnected: ${this.nodeId}`);
        }
    }
}
//# sourceMappingURL=node.js.map