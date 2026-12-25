import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "@/server/mcp";
import { withinLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";
const headers = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id", "cache-control": "no-store" };
const rpcError = (status: number, message: string, extra = {}) =>
  Response.json({ jsonrpc: "2.0", id: null, error: { code: -32000, message } }, { status, headers: { ...headers, ...extra } });

/** Stateless Streamable HTTP. There are no sessions, so GET and DELETE are not used. */
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 100_000) return rpcError(413, "Request is too large.");
  try {
    if (!(await withinLimit("mcp", req.headers, 120, 60))) return rpcError(429, "Limit is 120 requests a minute.", { "retry-after": "60" });
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await createMcpServer().connect(transport);
    const res = await transport.handleRequest(req);
    Object.entries(headers).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  } catch (e) {
    console.error("[readroom] mcp error", e);
    return rpcError(500, "The request could not be completed.");
  }
}
export const OPTIONS = () => new Response(null, { status: 204, headers });
const notAllowed = () => rpcError(405, "Send MCP requests with POST.", { allow: "POST, OPTIONS" });
export { notAllowed as GET, notAllowed as DELETE };
