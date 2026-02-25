import { config } from "./config.js";
import { createServer } from "./server.js";
const { gateway, wsHandler, fetch } = createServer();
Bun.serve({
    port: config.port,
    fetch,
    websocket: wsHandler,
});
console.log(`[gateway] Listening on ws://localhost:${config.port}/ws`);
console.log(`[gateway] API at http://localhost:${config.port}/api`);
console.log(`[gateway] Gateway ID: ${gateway.id}`);
//# sourceMappingURL=index.js.map