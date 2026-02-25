import { randomUUID } from "node:crypto";
import { MessageType } from "@swarm/core";
export class PeerGatewayConnection {
    peerId;
    peerUrl;
    ws;
    gateway;
    reconnectTimer = null;
    reconnectDelay = 1000;
    constructor(peerId, peerUrl, gateway) {
        this.peerId = peerId;
        this.peerUrl = peerUrl;
        this.gateway = gateway;
        this.ws = this.connect();
    }
    connect() {
        const ws = new WebSocket(this.peerUrl.replace(/^http/, "ws"));
        ws.onopen = () => {
            this.reconnectDelay = 1000;
            this.sendHello();
        };
        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                this.handleMessage(msg);
            }
            catch {
                console.error(`[peer] Bad message from ${this.peerId}`);
            }
        };
        ws.onclose = () => {
            console.log(`[peer] Disconnected from ${this.peerId}, reconnecting in ${this.reconnectDelay}ms`);
            this.scheduleReconnect();
        };
        ws.onerror = (err) => {
            console.error(`[peer] Error from ${this.peerId}:`, err);
        };
        return ws;
    }
    scheduleReconnect() {
        if (this.reconnectTimer)
            return;
        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30_000);
            this.ws = this.connect();
        }, this.reconnectDelay);
    }
    sendHello() {
        const agents = this.gateway.getRoutingTable();
        this.send({
            id: randomUUID(),
            type: MessageType.GW_HELLO,
            from: { gateway: this.gateway.id },
            to: { gateway: this.peerId },
            ts: Date.now(),
            payload: {
                gatewayId: this.gateway.id,
                peerUrl: `ws://localhost:${process.env["GATEWAY_PORT"] ?? 3000}/ws/peer`,
                agents,
            },
        });
    }
    send(msg) {
        if (this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(msg));
        }
    }
    handleMessage(msg) {
        switch (msg.type) {
            case MessageType.GW_WELCOME: {
                const payload = msg.payload;
                this.gateway.mergePeerRoutes(this.peerId, payload.agents);
                break;
            }
            case MessageType.GW_SYNC: {
                const payload = msg.payload;
                this.gateway.mergePeerRoutes(this.peerId, payload.agents);
                break;
            }
            case MessageType.GW_ROUTE: {
                const payload = msg.payload;
                this.gateway.routeMessage(payload.message, null);
                break;
            }
            case MessageType.GW_PING:
                this.send({
                    id: randomUUID(),
                    type: MessageType.GW_PONG,
                    from: { gateway: this.gateway.id },
                    to: { gateway: this.peerId },
                    ts: Date.now(),
                    replyTo: msg.id,
                    payload: {},
                });
                break;
            default:
                break;
        }
    }
    routeMessage(msg) {
        this.send({
            id: randomUUID(),
            type: MessageType.GW_ROUTE,
            from: { gateway: this.gateway.id },
            to: { gateway: this.peerId },
            ts: Date.now(),
            payload: { message: msg },
        });
    }
    close() {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        this.ws.close();
    }
}
//# sourceMappingURL=peer.js.map