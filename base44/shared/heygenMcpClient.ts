// Canonical transport for HeyGen's remote MCP server (streamable HTTP, JSON-RPC 2.0).
// Only the HeyGen integration service may import this module. It never logs or returns
// a bearer token, and it normalizes every provider failure into a small, safe shape.

export const HEYGEN_MCP_URL = "https://mcp.heygen.com/mcp/v1";
const PROTOCOL_VERSION = "2025-06-18";

export function sanitizeProviderMessage(message) {
  if (!message) return "";
  return String(message)
    .replace(/bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "bearer [redacted]")
    .replace(/[A-Za-z0-9_-]{40,}/g, "[redacted]")
    .slice(0, 400);
}

function parseRetryAfter(value) {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(1, Math.min(3600, Math.round(seconds)));
  const date = Date.parse(value);
  if (!Number.isNaN(date)) return Math.max(1, Math.min(3600, Math.round((date - Date.now()) / 1000)));
  return null;
}

function parseBody(text, contentType, expectedId) {
  if (!text) return null;
  if (contentType.includes("text/event-stream")) {
    const messages = [];
    for (const chunk of text.split(/\n\n/)) {
      const data = chunk
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n");
      if (!data) continue;
      try {
        messages.push(JSON.parse(data));
      } catch {
        // ignore non-JSON event payloads (keepalives)
      }
    }
    if (!messages.length) return null;
    return messages.find((m) => m && m.id === expectedId) || messages[messages.length - 1];
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function providerError(status, payload, retryAfterSeconds, fallbackMessage) {
  const rpcError = payload && payload.error ? payload.error : null;
  const providerCode = rpcError && rpcError.code ? String(rpcError.code) : null;
  const providerMessage = sanitizeProviderMessage(
    (rpcError && rpcError.message) || (payload && payload.error_description) || fallbackMessage || ""
  );

  let code = "provider_error";
  if (status === 401) code = "provider_unauthorized";
  else if (status === 403) code = "provider_forbidden";
  else if (status === 402) code = "insufficient_credit";
  else if (status === 429) code = "rate_limited";
  else if (status >= 500) code = "provider_unavailable";
  else if (providerCode === "-32601") code = "tool_not_supported";
  else if (providerCode === "-32602") code = "invalid_request";

  const error = new Error(providerMessage || code);
  error.code = code;
  error.status = status;
  error.providerCode = providerCode;
  error.providerMessage = providerMessage;
  error.retryAfterSeconds = retryAfterSeconds;
  return error;
}

async function rpc(accessToken, body, sessionId, timeoutMs) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": PROTOCOL_VERSION,
    Authorization: `Bearer ${accessToken}`,
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;

  const response = await fetch(HEYGEN_MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const text = await response.text().catch(() => "");
  return {
    status: response.status,
    ok: response.ok,
    sessionId: response.headers.get("mcp-session-id") || sessionId || null,
    retryAfterSeconds: parseRetryAfter(response.headers.get("retry-after")),
    payload: parseBody(text, response.headers.get("content-type") || "", body.id),
    text,
  };
}

// Opens one short-lived MCP session and hands back the two operations Phase 1 needs.
// Sessions are not persisted: each server call initializes its own, which keeps every
// request tenant-scoped and independent of another company's in-flight work.
export async function openHeyGenSession(accessToken, options = {}) {
  const timeoutMs = options.timeoutMs || 25000;

  const init = await rpc(
    accessToken,
    {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: "EstateSalen", version: "1.0.0" },
      },
    },
    null,
    timeoutMs
  );

  if (!init.ok) throw providerError(init.status, init.payload, init.retryAfterSeconds, init.text);
  if (init.payload && init.payload.error) {
    throw providerError(init.status, init.payload, init.retryAfterSeconds, init.text);
  }

  const sessionId = init.sessionId;
  const initResult = (init.payload && init.payload.result) || {};

  try {
    await rpc(accessToken, { jsonrpc: "2.0", method: "notifications/initialized" }, sessionId, timeoutMs);
  } catch {
    // The notification is advisory; a failure here does not invalidate the session.
  }

  return {
    sessionId,
    serverInfo: initResult.serverInfo || null,
    protocolVersion: initResult.protocolVersion || PROTOCOL_VERSION,
    capabilities: initResult.capabilities || {},
    listTools: async () => {
      const res = await rpc(accessToken, { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }, sessionId, timeoutMs);
      if (!res.ok) throw providerError(res.status, res.payload, res.retryAfterSeconds, res.text);
      if (res.payload && res.payload.error) {
        throw providerError(res.status, res.payload, res.retryAfterSeconds, res.text);
      }
      return (res.payload && res.payload.result && res.payload.result.tools) || [];
    },
    callTool: async (name, args) => {
      const res = await rpc(
        accessToken,
        { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: args || {} } },
        sessionId,
        timeoutMs
      );
      if (!res.ok) throw providerError(res.status, res.payload, res.retryAfterSeconds, res.text);
      if (res.payload && res.payload.error) {
        throw providerError(res.status, res.payload, res.retryAfterSeconds, res.text);
      }
      const result = (res.payload && res.payload.result) || {};
      if (result.isError) {
        const detail = Array.isArray(result.content)
          ? result.content.map((part) => part && part.text).filter(Boolean).join(" ")
          : "";
        const error = new Error(sanitizeProviderMessage(detail) || "provider_tool_error");
        error.code = "provider_tool_error";
        error.providerMessage = sanitizeProviderMessage(detail);
        throw error;
      }
      return result;
    },
  };
}

// Reads the OAuth identity endpoint. Used to prove which account was authorized,
// independent of anything the browser sent.
export async function fetchHeyGenIdentity(accessToken, userInfoUrl) {
  const response = await fetch(userInfoUrl, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  const text = await response.text().catch(() => "");
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  if (!response.ok) throw providerError(response.status, payload, parseRetryAfter(response.headers.get("retry-after")), text);
  return payload || {};
}