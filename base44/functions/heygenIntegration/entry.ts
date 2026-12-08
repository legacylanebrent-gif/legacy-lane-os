import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { validateCredentialEncryption } from "../../shared/integrationCrypto.ts";
import {
  heygenConfig,
  resolveClientId,
  providerGate,
  resolveCompanyAuthority,
  canManage,
  getConnection,
  sanitizeConnection,
  verifyConnection,
  discoverCapabilities,
  listProviderResource,
  callProviderTool,
  disconnectConnection,
  recordProviderFailure,
} from "../../shared/heygenService.ts";

// Single authenticated entry point for the HeyGen integration.
// Every action resolves the company from the signed-in user, so no caller can name
// another company's connection. Provider credentials never leave the server.
function failureStatus(code) {
  if (code === "rate_limited") return 429;
  if (code === "provider_unavailable") return 503;
  if (code === "provider_unauthorized" || code === "reauthorization_required") return 401;
  if (code === "tool_not_supported" || code === "invalid_request") return 400;
  if (code === "billable_tool_blocked") return 403;
  if (code === "insufficient_credit") return 402;
  return 502;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const service = base44.asServiceRole;
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action || "status";

    const authorityResult = await resolveCompanyAuthority(service, user, body.companyId || null);
    if (authorityResult.error && authorityResult.authority !== "staff") {
      return Response.json({ error: authorityResult.error }, { status: authorityResult.status });
    }
    const company = authorityResult.company;
    const manager = canManage(authorityResult.authority);

    const connection = await getConnection(service, company.id);
    const config = heygenConfig();
    const gate = providerGate();

    if (action === "status") {
      return Response.json({
        provider: "heygen",
        company: { id: company.id, name: company.display_name || company.legal_name || "" },
        authority: authorityResult.authority,
        canManage: manager,
        gate,
        config: {
          redirectUri: config.redirectUri,
          clientRegistered: Boolean(await resolveClientId(service)),
          encryptionReady: config.encryptionReady && await validateCredentialEncryption(),
        },
        connection: sanitizeConnection(connection),
      });
    }

    if (!manager) {
      return Response.json(
        { error: { code: "not_company_manager", message: "Only the company owner or an administrator can manage this integration" } },
        { status: 403 }
      );
    }

    if (!connection || !connection.credential_ciphertext) {
      return Response.json(
        { error: { code: "not_connected", message: "HeyGen is not connected for this company" } },
        { status: 409 }
      );
    }

    if (connection.rate_limited_until && Date.parse(connection.rate_limited_until) > Date.now()) {
      return Response.json(
        {
          error: {
            code: "rate_limited",
            message: "HeyGen asked us to wait before the next request",
            retry_at: connection.rate_limited_until,
          },
        },
        { status: 429 }
      );
    }

    try {
      if (action === "test") {
        const result = await verifyConnection(service, connection, user);
        return Response.json({
          ok: true,
          account: { label: result.connection.account_label, email: result.connection.account_email },
          toolCount: result.toolNames.length,
          capabilitySummary: result.capabilitySummary,
          accountSnapshot: result.accountSnapshot,
          connection: sanitizeConnection(result.connection),
        });
      }

      if (action === "discover") {
        const result = await discoverCapabilities(service, connection, user);
        return Response.json({
          ok: true,
          toolNames: result.toolNames,
          capabilitySummary: result.capabilitySummary,
          connection: sanitizeConnection(result.connection),
        });
      }

      if (action === "account") {
        return Response.json({
          ok: true,
          snapshot: connection.account_snapshot || {},
          captured_at: connection.last_verified_at || null,
        });
      }

      if (action === "list") {
        const result = await listProviderResource(service, connection, body.resource, user);
        return Response.json({ ok: true, ...result });
      }

      if (action === "call_tool") {
        const result = await callProviderTool(service, connection, body.tool, body.arguments, user);
        return Response.json({ ok: true, ...result });
      }

      if (action === "disconnect") {
        const result = await disconnectConnection(service, connection, user);
        return Response.json({
          ok: true,
          revoked: result.revoked,
          connection: sanitizeConnection(result.connection),
        });
      }

      return Response.json({ error: { code: "unknown_action", message: "Unknown action" } }, { status: 400 });
    } catch (providerError) {
      await recordProviderFailure(service, connection, providerError, `action_${action}`);
      return Response.json(
        {
          error: {
            code: providerError.code || "provider_error",
            message: providerError.providerMessage || providerError.message,
            retry_after_seconds: providerError.retryAfterSeconds || null,
          },
        },
        { status: failureStatus(providerError.code) }
      );
    }
  } catch (error) {
    return Response.json({ error: { code: error.code || "unexpected_error", message: error.message } }, { status: 500 });
  }
}