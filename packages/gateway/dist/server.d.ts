import type { ServerWebSocket } from "bun";
import { Hono } from "hono";
import { type NodeWsData } from "./connections/node.js";
import { Gateway } from "./gateway.js";
export declare function createServer(): {
    app: Hono<import("hono/types").BlankEnv, import("hono/types").BlankSchema, "/">;
    gateway: Gateway;
    wsHandler: {
        open(ws: ServerWebSocket<NodeWsData>): void;
        message(ws: ServerWebSocket<NodeWsData>, message: string | Buffer): void;
        close(ws: ServerWebSocket<NodeWsData>): void;
    };
    fetch: (req: Request, server: ReturnType<typeof Bun.serve>) => Response | Promise<Response>;
};
//# sourceMappingURL=server.d.ts.map