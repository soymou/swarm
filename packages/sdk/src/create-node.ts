import { Node, type NodeConfig } from "@swarm/node"

export type CreateNodeOptions = {
  gateway: string
  apiKey: string
  nodeId?: string
  metadata?: Record<string, unknown>
}

export function createNode(opts: CreateNodeOptions): Node {
  const cfg: NodeConfig = {
    nodeId: opts.nodeId,
    gatewayUrl: opts.gateway,
    apiKey: opts.apiKey,
    metadata: opts.metadata,
  }
  return new Node(cfg)
}
