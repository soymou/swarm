import type { Message, SessionJoinedPayload } from "@swarm/core";
import type { Node } from "./node.js";
export declare class SessionClient {
    private node;
    private pending;
    constructor(node: Node);
    handleResponse(msg: Message<SessionJoinedPayload>): void;
    join(sessionId: string, agentId: string): Promise<SessionJoinedPayload>;
    leave(sessionId: string, agentId: string): Promise<void>;
}
//# sourceMappingURL=session.d.ts.map