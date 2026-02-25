import { Node } from "@swarm/node";
export function createNode(opts) {
    const cfg = {
        nodeId: opts.nodeId,
        gatewayUrl: opts.gateway,
        apiKey: opts.apiKey,
        metadata: opts.metadata,
    };
    return new Node(cfg);
}
//# sourceMappingURL=create-node.js.map