import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { PeerGatewayConnection } from "../connections/peer.js";
import { getDb } from "../db/index.js";
import { peers } from "../db/schema.js";
export function peersRouter(gateway) {
    const app = new Hono();
    // POST /api/peers — add a peer gateway
    app.post("/", async (c) => {
        const body = await c.req.json();
        const { peerUrl } = body;
        const peerId = body.peerId ?? randomUUID();
        const db = getDb();
        db.insert(peers)
            .values({ gatewayId: peerId, peerUrl, addedAt: new Date() })
            .onConflictDoUpdate({ target: peers.gatewayId, set: { peerUrl } })
            .run();
        const conn = new PeerGatewayConnection(peerId, peerUrl, gateway);
        gateway.addPeer(peerId, peerUrl, conn);
        return c.json({ peerId, peerUrl });
    });
    app.get("/", (c) => {
        const connected = Array.from(gateway.peerConnections.entries()).map(([id, conn]) => ({
            gatewayId: id,
            peerUrl: conn.peerUrl,
        }));
        return c.json({ peers: connected });
    });
    return app;
}
//# sourceMappingURL=peers.js.map