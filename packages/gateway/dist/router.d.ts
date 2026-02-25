import type { Message } from "@swarm/core";
import type { Gateway } from "./gateway.js";
export declare class Router {
    private gateway;
    constructor(gateway: Gateway);
    route(msg: Message, fromNodeId: string | null): void;
}
//# sourceMappingURL=router.d.ts.map