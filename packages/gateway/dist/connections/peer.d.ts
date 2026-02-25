import type { Message } from "@swarm/core";
import type { Gateway } from "../gateway.js";
export declare class PeerGatewayConnection {
    readonly peerId: string;
    readonly peerUrl: string;
    private ws;
    private gateway;
    private reconnectTimer;
    private reconnectDelay;
    constructor(peerId: string, peerUrl: string, gateway: Gateway);
    private connect;
    private scheduleReconnect;
    private sendHello;
    send(msg: Message): void;
    private handleMessage;
    routeMessage(msg: Message): void;
    close(): void;
}
//# sourceMappingURL=peer.d.ts.map