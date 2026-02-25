import { Node } from "@swarm/node";
export type CreateNodeOptions = {
    gateway: string;
    apiKey: string;
    nodeId?: string;
    metadata?: Record<string, unknown>;
};
export declare function createNode(opts: CreateNodeOptions): Node;
//# sourceMappingURL=create-node.d.ts.map