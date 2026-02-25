/** Hash an API key with HMAC-SHA256 using the gateway secret */
export declare function hashApiKey(key: string): string;
/** Generate a new random API key (not stored — caller stores the hash) */
export declare function generateApiKey(): string;
/** Register an API key for a node, returns the plaintext key (shown once) */
export declare function registerApiKey(nodeId: string): string;
/** Validate an API key, returns the nodeId if valid */
export declare function validateApiKey(key: string): string | null;
/** Generate a short-lived session token (simple HMAC over nodeId + ts) */
export declare function generateSessionToken(nodeId: string): string;
/** Validate a session token, returns nodeId if valid */
export declare function validateSessionToken(token: string): string | null;
//# sourceMappingURL=auth.d.ts.map