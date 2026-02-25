import { Agent } from "@swarm/node";
import { createProvider } from "@swarm/node";
function resolveCredential(cfg) {
    if (cfg.oauthToken)
        return { type: "oauth", token: cfg.oauthToken };
    if (cfg.apiKey)
        return { type: "api_key", key: cfg.apiKey };
    throw new Error("No credential provided — set apiKey or oauthToken");
}
export async function createAgent(opts) {
    const { provider: providerCfg, ...agentOpts } = opts;
    let cfg;
    if ("credential" in providerCfg) {
        cfg = providerCfg;
    }
    else {
        const credential = resolveCredential(providerCfg);
        cfg = { ...providerCfg, credential };
    }
    const provider = await createProvider(cfg);
    return new Agent({ ...agentOpts, provider });
}
//# sourceMappingURL=create-agent.js.map