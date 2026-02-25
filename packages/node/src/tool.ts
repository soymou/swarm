import type { JSONSchema } from "@swarm/core"

export type ToolContext = {
  agentId: string
  nodeId: string
  sessionId?: string
}

export type Tool = {
  name: string
  description: string
  parameters: JSONSchema
  execute: (params: unknown, ctx: ToolContext) => Promise<unknown>
}

/** HTTP tool executor — POSTs params to a URL and returns the response */
export function httpTool(
  name: string,
  description: string,
  parameters: JSONSchema,
  url: string,
  method = "POST",
  headers: Record<string, string> = {},
): Tool {
  return {
    name,
    description,
    parameters,
    execute: async (params) => {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...headers },
        body: method !== "GET" ? JSON.stringify(params) : undefined,
      })
      if (!res.ok) {
        throw new Error(`HTTP tool ${name} failed: ${res.status} ${res.statusText}`)
      }
      const ct = res.headers.get("content-type") ?? ""
      if (ct.includes("application/json")) {
        return res.json()
      }
      return res.text()
    },
  }
}
