import { secrets } from "base44:runtime";
import { encryptCredentials, decryptCredentials, encryptionConfigured } from "./integrationCrypto.ts";
import { openHeyGenSession, fetchHeyGenIdentity, sanitizeProviderMessage } from "./heygenMcpClient.ts";
import { buildCapabilitySummary, HEYGEN_BILLABLE_TOOLS } from "./heygenCapabilities.ts";

// ─────────────────────────────────────────────────────────────────────────────
// Canonical HeyGen integration service.
//
// Every HeyGen operation in EstateSalen goes through this module: OAuth, token
// management, verification, discovery, provider calls, error normalization and the
// connection lifecycle. Features must not build their own HeyGen client.
//
// Tenancy: a connection is resolved from the requesting user's own company. There is
// no lookup path that returns another company's connection, and no EstateSalen-funded
// credential fallback exists.
// ─────────────────────────────────────────────────────────────────────────────

export const HEYGEN_ENDPOINTS = {
  mcp: "https://mcp.heygen.com/mcp/v1",
  authorize: "https://api2.heygen.com/v1/oauth/authorize",
  token: "https://api2.heygen.com/v1/oauth/token",
  revoke: "https://api2.heygen.com/v1/oauth/revoke",
  userInfo: "https://api2.heygen.com/v1/oauth/userinfo",
  scope: "openid profile email",
};

// HeyGen refuses a callback that is not registered to the client it is authorizing with.
// That is why this app identifies itself with a client-metadata document (its client id is
// the document's own URL) instead of HeyGen's shared default client.
export const HEYGEN_PROVIDER_NOTICE = {
  code: "client_metadata",
  summary:
    "HeyGen authorizes this app through its own public client-metadata document, so the callback HeyGen returns to is registered to EstateSalen itself rather than a shared client.",
  requirement:
    "Each company signs in with its own HeyGen account, and every render bills that account's own plan.",
  evidence: "https://developers.heygen.com/docs/mcp/overview",
};

function readSecret(name) {
  try {
    const value = secrets.get(name);
    return value ? String(value).trim() : null;
  } catch {
    return null;
  }
}

// HeyGen's OAuth identity for this app. The client_id IS the URL of the public
// client-metadata document this app serves, and HeyGen reads its redirect_uris to learn
// the callback it may return to. The document must be served from the exact origin used
// in client_id, so both are pinned to the app's own function host.
export const HEYGEN_PUBLIC_ORIGIN = "https://estatesalen.base44.app";
export const HEYGEN_CLIENT_URI = "https://estatesalen.com";
export const HEYGEN_CLIENT_ID = `${HEYGEN_PUBLIC_ORIGIN}/functions/heygenClientMetadata`;
export const HEYGEN_REDIRECT_URI = `${HEYGEN_PUBLIC_ORIGIN}/functions/heygenOAuthCallback`;

export function heygenConfig() {
  return {
    redirectUri: readSecret("HEYGEN_OAUTH_REDIRECT_URI") || HEYGEN_REDIRECT_URI,
    encryptionReady: encryptionConfigured(),
    billableAllowed: readSecret("HEYGEN_ALLOW_BILLABLE") === "true",
  };
}

export function providerGate() {
  return { ...HEYGEN_PROVIDER_NOTICE, blocked: readSecret("HEYGEN_OAUTH_GATE_CLOSED") === "true" };
}

// ── OAuth client identity ────────────────────────────────────────────────────
// EstateSalen's client id is the URL of its own client-metadata document, so the callback
// HeyGen returns to is registered to this app. Dynamic registration is deliberately not
// used: it answers with one shared client whose redirect URIs are not ours, which is what
// produced "Invalid redirect Uri". An approved client id can still be set as a secret.

export function resolveClientId() {
  return readSecret("HEYGEN_OAUTH_CLIENT_ID") || HEYGEN_CLIENT_ID;
}

function pageOf(result) {
  if (!result) return [];
  return Array.isArray(result) ? result : result.items || [];
}

// ── Company authority ────────────────────────────────────────────────────────

export async function resolveCompanyAuthority(service, user, companyId) {
  if (!user) return { status: 401, error: { code: "unauthorized", message: "Sign-in required" } };

  let company = null;
  if (companyId) {
    company = await service.entities.Company.get(companyId).catch((e) =>
      e.status === 404 ? null : Promise.reject(e)
    );
    if (!company) return { status: 404, error: { code: "company_not_found", message: "Company not found" } };
  } else {
    const byPrimary = pageOf(
      await service.entities.Company.filter({ primary_contact_user_id: user.id }, { limit: 1 })
    );
    if (byPrimary.length) company = byPrimary[0];
    else {
      const byMember = pageOf(await service.entities.Company.filter({ member_user_ids: user.id }, { limit: 1 }));
      if (byMember.length) company = byMember[0];
    }
  }

  if (!company) {
    return { status: 403, error: { code: "no_company_membership", message: "No company membership found" } };
  }

  const isOwner = company.primary_contact_user_id === user.id;
  const isPlatformAdmin = user.role === "admin";
  const isStaff = (company.member_user_ids || []).includes(user.id);

  if (!isOwner && !isPlatformAdmin) {
    return {
      company,
      authority: isStaff ? "staff" : "none",
      status: 403,
      error: {
        code: "not_company_manager",
        message: "Only the company owner or an administrator can manage this integration",
      },
    };
  }

  return { company, authority: isPlatformAdmin && !isOwner ? "platform_admin" : "owner" };
}

export function canManage(authority) {
  return authority === "owner" || authority === "platform_admin";
}

// ── Connection storage ───────────────────────────────────────────────────────

export async function getConnection(service, companyId, provider = "heygen") {
  const rows = pageOf(
    await service.entities.CompanyIntegrationConnection.filter({ company_id: companyId, provider }, { limit: 1 })
  );
  return rows[0] || null;
}

export async function upsertConnection(service, companyId, patch) {
  const existing = await getConnection(service, companyId);
  if (existing) {
    return await service.entities.CompanyIntegrationConnection.update(existing.id, patch);
  }
  return await service.entities.CompanyIntegrationConnection.create({
    company_id: companyId,
    provider: "heygen",
    status: "not_connected",
    authorized_user_ids: [],
    ...patch,
  });
}

export function appendAudit(audit, entry) {
  const next = Array.isArray(audit) ? [...audit] : [];
  next.push({ at: new Date().toISOString(), ...entry });
  return next.slice(-40);
}

async function recordFailure(service, connection, error, action) {
  if (!connection) return;
  const now = new Date().toISOString();
  const code = error && error.code ? error.code : "provider_error";
  const message = sanitizeProviderMessage((error && (error.providerMessage || error.message)) || "Provider error");
  const status =
    code === "rate_limited" || code === "provider_unavailable"
      ? "provider_unavailable"
      : code === "provider_unauthorized" || code === "reauthorization_required"
      ? "reauthorization_required"
      : connection.status;

  const patch = {
    status,
    last_error_at: now,
    last_error_code: code,
    last_error_message: message,
    audit: appendAudit(connection.audit, {
      action,
      status_from: connection.status,
      status_to: status,
      detail: `${code}: ${message}`,
    }),
  };
  if (code === "rate_limited" && error.retryAfterSeconds) {
    patch.rate_limited_until = new Date(Date.now() + error.retryAfterSeconds * 1000).toISOString();
  }
  await service.entities.CompanyIntegrationConnection.update(connection.id, patch).catch(() => null);
}

// ── Token lifecycle ──────────────────────────────────────────────────────────

function tokenBundle(payload, previousRefreshToken) {
  const expiresIn = Number(payload && payload.expires_in);
  return {
    access_token: payload.access_token,
    refresh_token: (payload && payload.refresh_token) || previousRefreshToken || null,
    token_type: (payload && payload.token_type) || "Bearer",
    scope: (payload && payload.scope) || "",
    expires_at: Number.isFinite(expiresIn) ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
  };
}

async function postForm(url, params) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams(params).toString(),
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text().catch(() => "");
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  return { ok: response.ok, status: response.status, payload, text };
}

function tokenError(result) {
  const providerCode = result.payload && result.payload.error ? String(result.payload.error) : "token_error";
  const error = new Error(sanitizeProviderMessage((result.payload && result.payload.error_description) || providerCode));
  error.providerCode = providerCode;
  if (providerCode === "invalid_grant") error.code = "reauthorization_required";
  else if (providerCode === "invalid_client") error.code = "client_configuration_error";
  else error.code = "token_exchange_failed";
  error.providerMessage = sanitizeProviderMessage((result.payload && result.payload.error_description) || providerCode);
  return error;
}

export async function exchangeAuthorizationCode({ code, codeVerifier, redirectUri, clientId }) {
  const result = await postForm(HEYGEN_ENDPOINTS.token, {
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    code_verifier: codeVerifier,
  });
  if (!result.ok) throw tokenError(result);
  return tokenBundle(result.payload, null);
}

async function refreshTokenBundle(credentials, clientId) {
  if (!credentials.refresh_token) {
    const error = new Error("No refresh token stored");
    error.code = "reauthorization_required";
    throw error;
  }
  const result = await postForm(HEYGEN_ENDPOINTS.token, {
    grant_type: "refresh_token",
    refresh_token: credentials.refresh_token,
    client_id: clientId,
  });
  if (!result.ok) throw tokenError(result);
  return tokenBundle(result.payload, credentials.refresh_token);
}

export async function storeCredentials(service, connection, bundle, extra = {}) {
  const aad = `${connection.company_id}:${connection.provider}`;
  const ciphertext = await encryptCredentials(bundle, aad);
  return await service.entities.CompanyIntegrationConnection.update(connection.id, {
    credential_ciphertext: ciphertext,
    access_expires_at: bundle.expires_at || null,
    scopes: bundle.scope ? String(bundle.scope).split(" ").filter(Boolean) : connection.scopes,
    ...extra,
  });
}

export async function ensureAccessToken(service, connection) {
  const aad = `${connection.company_id}:${connection.provider}`;
  const credentials = await decryptCredentials(connection.credential_ciphertext, aad).catch(() => null);

  if (!credentials || !credentials.access_token) {
    const error = new Error("This connection has no usable credential");
    error.code = "reauthorization_required";
    throw error;
  }

  const expiresAt = credentials.expires_at ? Date.parse(credentials.expires_at) : null;
  const fresh = !expiresAt || expiresAt - Date.now() > 60000;
  if (fresh) return { accessToken: credentials.access_token, credentials };

  const clientId = await resolveClientId(service);
  if (!clientId) {
    const error = new Error("OAuth client is not configured");
    error.code = "client_configuration_error";
    throw error;
  }

  try {
    const bundle = await refreshTokenBundle(credentials, clientId);
    const updated = await storeCredentials(service, connection, bundle, {
      last_error_at: null,
      last_error_code: null,
      last_error_message: null,
      audit: appendAudit(connection.audit, { action: "token_refreshed", detail: "Access token refreshed with the stored refresh token" }),
    });
    return { accessToken: bundle.access_token, credentials: bundle, connection: updated };
  } catch (error) {
    await recordFailure(service, connection, error, "token_refresh_failed");
    throw error;
  }
}

// ── Verification, discovery, account ─────────────────────────────────────────

function structuredFromToolResult(result) {
  if (!result) return {};
  if (result.structuredContent) return result.structuredContent;
  const text = (result.content || [])
    .map((part) => (part && part.text ? part.text : ""))
    .filter(Boolean)
    .join("\n");
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { text: text.slice(0, 2000) };
  }
}

function trimSnapshot(value) {
  if (!value || typeof value !== "object") return {};
  const serialized = JSON.stringify(value);
  if (serialized.length <= 6000) return value;
  return { truncated: true, keys: Object.keys(value).slice(0, 25) };
}

export async function verifyConnection(service, connection, actor) {
  const config = heygenConfig();
  const { accessToken, credentials } = await ensureAccessToken(service, connection);

  const identity = await fetchHeyGenIdentity(accessToken, HEYGEN_ENDPOINTS.userInfo).catch(() => ({}));
  const session = await openHeyGenSession(accessToken);
  const tools = await session.listTools();
  const toolNames = tools.map((tool) => tool && tool.name).filter(Boolean);
  const capabilitySummary = buildCapabilitySummary(toolNames);

  let accountSnapshot = {};
  if (toolNames.includes("get_current_user")) {
    const result = await session.callTool("get_current_user", {}).catch(() => null);
    if (result) accountSnapshot = trimSnapshot(structuredFromToolResult(result));
  }

  const now = new Date().toISOString();
  const updated = await service.entities.CompanyIntegrationConnection.update(connection.id, {
    status: "connected",
    account_label: identity.name || identity.email || connection.account_label || "",
    account_email: identity.email || connection.account_email || "",
    provider_account_id: identity.sub || connection.provider_account_id || "",
    scopes: credentials.scope ? String(credentials.scope).split(" ").filter(Boolean) : connection.scopes,
    last_verified_at: now,
    last_error_at: null,
    last_error_code: null,
    last_error_message: null,
    capabilities: {
      tool_count: toolNames.length,
      tools: tools.map((tool) => ({
        name: tool && tool.name,
        description: String((tool && tool.description) || "").slice(0, 160),
      })),
      server: session.serverInfo || null,
      protocol_version: session.protocolVersion || null,
    },
    capability_summary: capabilitySummary,
    discovered_at: now,
    account_snapshot: accountSnapshot,
    audit: appendAudit(connection.audit, {
      action: "verified",
      actor_id: actor ? actor.id : null,
      actor_name: actor ? actor.full_name : null,
      status_from: connection.status,
      status_to: "connected",
      detail: `${toolNames.length} provider tools discovered`,
    }),
  });

  return { connection: updated, toolNames, capabilitySummary, accountSnapshot, serverInfo: session.serverInfo };
}

export async function discoverCapabilities(service, connection, actor) {
  const { accessToken } = await ensureAccessToken(service, connection);
  const session = await openHeyGenSession(accessToken);
  const tools = await session.listTools();
  const toolNames = tools.map((tool) => tool && tool.name).filter(Boolean);
  const capabilitySummary = buildCapabilitySummary(toolNames);
  const now = new Date().toISOString();

  const updated = await service.entities.CompanyIntegrationConnection.update(connection.id, {
    status: "connected",
    capabilities: {
      tool_count: toolNames.length,
      tools: tools.map((tool) => ({
        name: tool && tool.name,
        description: String((tool && tool.description) || "").slice(0, 160),
      })),
      server: session.serverInfo || null,
      protocol_version: session.protocolVersion || null,
    },
    capability_summary: capabilitySummary,
    discovered_at: now,
    last_verified_at: now,
    audit: appendAudit(connection.audit, {
      action: "capability_discovery",
      actor_id: actor ? actor.id : null,
      actor_name: actor ? actor.full_name : null,
      detail: `${toolNames.length} provider tools discovered`,
    }),
  });

  return { connection: updated, toolNames, capabilitySummary };
}

const LIST_TOOL_MAP = {
  voices: { tool: "list_voices", args: { type: "private" } },
  avatars: { tool: "list_avatar_groups", args: {} },
  brand_kits: { tool: "list_brand_kits", args: {} },
  templates: { tool: "list_templates", args: {} },
  videos: { tool: "list_videos", args: {} },
};

export async function listProviderResource(service, connection, resource, actor) {
  const mapping = LIST_TOOL_MAP[resource];
  if (!mapping) {
    const error = new Error("Unknown resource");
    error.code = "invalid_request";
    throw error;
  }
  const discovered = (connection.capabilities && connection.capabilities.tools) || [];
  if (!discovered.some((tool) => tool.name === mapping.tool)) {
    const error = new Error(`${mapping.tool} is not available on this account`);
    error.code = "tool_not_supported";
    throw error;
  }

  const { accessToken } = await ensureAccessToken(service, connection);
  const session = await openHeyGenSession(accessToken);
  const result = await session.callTool(mapping.tool, mapping.args);
  const payload = structuredFromToolResult(result);

  await service.entities.CompanyIntegrationConnection.update(connection.id, {
    last_used_at: new Date().toISOString(),
    audit: appendAudit(connection.audit, {
      action: "provider_read",
      actor_id: actor ? actor.id : null,
      actor_name: actor ? actor.full_name : null,
      detail: mapping.tool,
    }),
  }).catch(() => null);

  return { resource, tool: mapping.tool, data: trimSnapshot(payload) };
}

// Executes one allow-listed provider tool for THIS company only.
// Phase 1 is discovery-only: any tool that would spend the company's credits is refused
// unless the deployment explicitly opts in.
export async function callProviderTool(service, connection, toolName, args, actor) {
  const config = heygenConfig();
  const discovered = (connection.capabilities && connection.capabilities.tools) || [];
  if (!toolName || !discovered.some((tool) => tool.name === toolName)) {
    const error = new Error("That tool is not available on this account");
    error.code = "tool_not_supported";
    throw error;
  }
  if (HEYGEN_BILLABLE_TOOLS.includes(toolName) && !config.billableAllowed) {
    const error = new Error(
      "This tool spends the company's HeyGen credits, and Phase 1 does not start billable generation"
    );
    error.code = "billable_tool_blocked";
    throw error;
  }

  const { accessToken } = await ensureAccessToken(service, connection);
  const session = await openHeyGenSession(accessToken);
  const result = await session.callTool(toolName, args || {});
  const payload = structuredFromToolResult(result);

  await service.entities.CompanyIntegrationConnection.update(connection.id, {
    last_used_at: new Date().toISOString(),
    audit: appendAudit(connection.audit, {
      action: "provider_tool_call",
      actor_id: actor ? actor.id : null,
      actor_name: actor ? actor.full_name : null,
      detail: toolName,
    }),
  }).catch(() => null);

  return { tool: toolName, data: trimSnapshot(payload) };
}

// ── Lifecycle ────────────────────────────────────────────────────────────────

export async function disconnectConnection(service, connection, actor) {
  const clientId = await resolveClientId(service);
  const aad = `${connection.company_id}:${connection.provider}`;
  const credentials = await decryptCredentials(connection.credential_ciphertext, aad).catch(() => null);

  let revoked = false;
  if (credentials && credentials.access_token && clientId) {
    const tokens = [credentials.access_token, credentials.refresh_token].filter(Boolean);
    for (const token of tokens) {
      const result = await postForm(HEYGEN_ENDPOINTS.revoke, { token, client_id: clientId }).catch(() => null);
      if (result && result.ok) revoked = true;
    }
  }

  const updated = await service.entities.CompanyIntegrationConnection.update(connection.id, {
    status: "disconnected",
    credential_ciphertext: null,
    access_expires_at: null,
    refresh_expires_at: null,
    disconnected_at: new Date().toISOString(),
    capabilities: {},
    capability_summary: [],
    account_snapshot: {},
    audit: appendAudit(connection.audit, {
      action: "disconnected",
      actor_id: actor ? actor.id : null,
      actor_name: actor ? actor.full_name : null,
      status_from: connection.status,
      status_to: "disconnected",
      detail: revoked ? "Provider access revoked and local credentials deleted" : "Local credentials deleted",
    }),
  });

  return { connection: updated, revoked };
}

// Everything a browser may see. Credentials are never part of this shape.
export function sanitizeConnection(connection) {
  if (!connection) return null;
  return {
    id: connection.id,
    company_id: connection.company_id,
    provider: connection.provider,
    status: connection.status,
    account_label: connection.account_label || "",
    account_email: connection.account_email || "",
    scopes: connection.scopes || [],
    connected_at: connection.connected_at || null,
    disconnected_at: connection.disconnected_at || null,
    last_verified_at: connection.last_verified_at || null,
    last_used_at: connection.last_used_at || null,
    last_error_at: connection.last_error_at || null,
    last_error_code: connection.last_error_code || null,
    last_error_message: connection.last_error_message || null,
    rate_limited_until: connection.rate_limited_until || null,
    capability_summary: connection.capability_summary || [],
    account_snapshot: connection.account_snapshot || {},
    capabilities: {
      tool_count: (connection.capabilities && connection.capabilities.tool_count) || 0,
      tools: (connection.capabilities && connection.capabilities.tools) || [],
      server: (connection.capabilities && connection.capabilities.server) || null,
      protocol_version: (connection.capabilities && connection.capabilities.protocol_version) || null,
    },
    discovered_at: connection.discovered_at || null,
    audit: (connection.audit || []).slice(-12),
  };
}

export { recordFailure as recordProviderFailure, structuredFromToolResult };