import { randomUUID } from "node:crypto"
import type { MemoryDataPayload, Message } from "@swarm/core"
import { MessageType } from "@swarm/core"
import type { Node } from "./node.js"

export class MemoryClient {
  private node: Node
  private pending = new Map<string, (data: MemoryDataPayload) => void>()

  constructor(node: Node) {
    this.node = node
  }

  /** Called by Node when a MEMORY_DATA response arrives */
  handleResponse(msg: Message<MemoryDataPayload>) {
    const resolve = msg.replyTo ? this.pending.get(msg.replyTo) : undefined
    if (resolve) {
      this.pending.delete(msg.replyTo!)
      resolve(msg.payload)
    }
  }

  async read(namespace: string, key: string): Promise<string | null> {
    const id = randomUUID()
    const promise = new Promise<MemoryDataPayload>((resolve) => {
      this.pending.set(id, resolve)
      setTimeout(() => {
        this.pending.delete(id)
        resolve({ namespace, key, value: null, found: false })
      }, 5000)
    })

    this.node.send({
      id,
      type: MessageType.MEMORY_READ,
      from: { nodeId: this.node.nodeId },
      to: { gateway: this.node.gatewayId },
      ts: Date.now(),
      payload: { namespace, key },
    } satisfies Message)

    const data = await promise
    return data.value as string | null
  }

  async write(
    namespace: string,
    key: string,
    value: string,
    permissions?: Array<{ agentId: string; access: "r" | "rw" }>,
  ): Promise<void> {
    const id = randomUUID()
    const promise = new Promise<void>((resolve) => {
      this.pending.set(id, () => resolve())
      setTimeout(() => {
        this.pending.delete(id)
        resolve()
      }, 5000)
    })

    this.node.send({
      id,
      type: MessageType.MEMORY_WRITE,
      from: { nodeId: this.node.nodeId },
      to: { gateway: this.node.gatewayId },
      ts: Date.now(),
      payload: { namespace, key, value, permissions },
    } satisfies Message)

    await promise
  }
}
