/** HTTP tool executor — POSTs params to a URL and returns the response */
export function httpTool(name, description, parameters, url, method = "POST", headers = {}) {
    return {
        name,
        description,
        parameters,
        execute: async (params) => {
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json", ...headers },
                body: method !== "GET" ? JSON.stringify(params) : undefined,
            });
            if (!res.ok) {
                throw new Error(`HTTP tool ${name} failed: ${res.status} ${res.statusText}`);
            }
            const ct = res.headers.get("content-type") ?? "";
            if (ct.includes("application/json")) {
                return res.json();
            }
            return res.text();
        },
    };
}
//# sourceMappingURL=tool.js.map