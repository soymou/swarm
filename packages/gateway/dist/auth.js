import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { config } from "./config.js";
import { getDb } from "./db/index.js";
import { apiKeys } from "./db/schema.js";
/** Hash an API key with HMAC-SHA256 using the gateway secret */
export function hashApiKey(key) {
    return createHmac("sha256", config.secret).update(key).digest("hex");
}
/** Generate a new random API key (not stored — caller stores the hash) */
export function generateApiKey() {
    return randomBytes(32).toString("hex");
}
/** Register an API key for a node, returns the plaintext key (shown once) */
export function registerApiKey(nodeId) {
    const key = generateApiKey();
    const hash = hashApiKey(key);
    const db = getDb();
    db.insert(apiKeys).values({ keyHash: hash, nodeId, createdAt: new Date() }).run();
    return key;
}
/** Validate an API key, returns the nodeId if valid */
export function validateApiKey(key) {
    const hash = hashApiKey(key);
    const db = getDb();
    const row = db.select().from(apiKeys).where(eq(apiKeys.keyHash, hash)).get();
    return row?.nodeId ?? null;
}
/** Generate a short-lived session token (simple HMAC over nodeId + ts) */
export function generateSessionToken(nodeId) {
    const ts = Date.now().toString();
    const sig = createHmac("sha256", config.secret).update(`${nodeId}:${ts}`).digest("hex");
    return Buffer.from(JSON.stringify({ nodeId, ts, sig })).toString("base64url");
}
/** Validate a session token, returns nodeId if valid */
export function validateSessionToken(token) {
    try {
        const { nodeId, ts, sig } = JSON.parse(Buffer.from(token, "base64url").toString());
        const expected = createHmac("sha256", config.secret).update(`${nodeId}:${ts}`).digest("hex");
        const sigBuf = Buffer.from(sig, "hex");
        const expBuf = Buffer.from(expected, "hex");
        if (sigBuf.length !== expBuf.length)
            return null;
        if (!timingSafeEqual(sigBuf, expBuf))
            return null;
        return nodeId;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=auth.js.map