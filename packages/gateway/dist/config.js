export const config = {
    port: Number(process.env["GATEWAY_PORT"] ?? 3000),
    secret: process.env["GATEWAY_SECRET"] ?? "dev-secret",
    dataDir: process.env["GATEWAY_DATA_DIR"] ?? "./data",
    gatewayId: process.env["GATEWAY_ID"] ?? `gw-${process.pid}`,
};
//# sourceMappingURL=config.js.map