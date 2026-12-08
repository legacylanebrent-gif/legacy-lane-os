import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { randomToken, validateCredentialEncryption } from "../../shared/integrationCrypto.ts";
import {
  HEYGEN_ENDPOINTS,
  heygenConfig,
  resolveClientId,
  getConnection,
  upsertConnection,
  storeCredentials,
  verifyConnection,
  exchangeAuthorizationCode,
  appendAudit,
} from "../../shared/heygenService.ts";
import { fetchHeyGenIdentity, sanitizeProviderMessage } from "../../shared/heygenMcpClient.ts";

// OAuth callback for the HeyGen integration. Public endpoint (the provider redirects a
// browser here), so it authenticates the REQUEST instead of the user:
//   • state must exist, be pending, unexpired and unconsumed
//   • the attempt is claimed exactly once, so a replayed callback is refused
//   • the code is exchanged server-side with the attempt's own PKCE verifier
//   • the connection is written for the attempt's company only
function appBase(req) {
  const header = req.headers.get("x-base44-app-url");
  if (header) return header.replace(/\/+$/, "");
  return "https://estatesalen.com";
}

function redirect(req, params) {
  const url = new URL("/MyProfile", appBase(req));
  url.searchParams.set("tab", "integrations");
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return Response.redirect(url.toString(), 302);
}

export default async function (req) {
  let service = null;
  let claimedAttempt = null;
  try {
    const base44 = createClientFromRequest(req);
    service = base44.asServiceRole;
    const url = new URL(req.url);
    const state = url.searchParams.get("state");
    const code = url.searchParams.get("code");
    const providerError = url.searchParams.get("error");
    const providerErrorDescription = url.searchParams.get("error_description");

    if (!state) {
      return Response.json({ error: { code: "missing_state", message: "Authorization state is missing" } }, { status: 400 });
    }

    const attempts = await service.entities.CompanyIntegrationAuthAttempt.filter(
      { state, provider: "heygen" },
      { limit: 1 }
    );
    const attempt = (attempts.items || attempts)[0];
    if (!attempt) {
      return Response.json({ error: { code: "unknown_state", message: "Unknown authorization attempt" } }, { status: 400 });
    }
    if (attempt.status !== "pending") {
      return Response.json(
        { error: { code: "replayed_callback", message: "This authorization attempt was already used" } },
        { status: 409 }
      );
    }
    if (Date.parse(attempt.expires_at) < Date.now()) {
      await service.entities.CompanyIntegrationAuthAttempt.update(attempt.id, {
        status: "expired",
        error_code: "expired",
        error_message: "Authorization attempt expired",
      }).catch(() => null);
      return redirect(req, { heygen: "error", reason: "expired" });
    }

    // Claim the attempt exactly once. Two racing callbacks both write; only the one
    // whose token survives the read-back proceeds.
    const consumeToken = randomToken(16);
    await service.entities.CompanyIntegrationAuthAttempt.update(attempt.id, {
      status: "consumed",
      consumed_at: new Date().toISOString(),
      consume_token: consumeToken,
    });
    const claimed = await service.entities.CompanyIntegrationAuthAttempt.get(attempt.id);
    if (!claimed || claimed.consume_token !== consumeToken) {
      return Response.json(
        { error: { code: "replayed_callback", message: "This authorization attempt was already used" } },
        { status: 409 }
      );
    }

    claimedAttempt = attempt;
    const company = await service.entities.Company.get(attempt.company_id).catch(() =>
      null
    );
    if (!company) {
      return redirect(req, { heygen: "error", reason: "company_not_found" });
    }

    if (providerError) {
      await service.entities.CompanyIntegrationAuthAttempt.update(attempt.id, {
        status: "denied",
        error_code: providerError,
        error_message: String(providerErrorDescription || "").slice(0, 300),
      }).catch(() => null);
      const existing = await getConnection(service, company.id);
      await upsertConnection(service, company.id, {
        status: "disconnected",
        audit: appendAudit(existing ? existing.audit : [], {
          action: "authorization_denied",
          actor_id: attempt.initiated_by,
          actor_name: attempt.initiated_by_name,
          status_from: existing ? existing.status : "not_connected",
          status_to: "disconnected",
          detail: String(providerError).slice(0, 120),
        }),
      });
      return redirect(req, { heygen: "denied", reason: providerError });
    }

    if (!code) {
      return redirect(req, { heygen: "error", reason: "missing_code" });
    }

    const config = heygenConfig();
    if (!config.encryptionReady) {
      return redirect(req, { heygen: "error", reason: "integration_not_configured" });
    }
    // The code was issued to this app's own registered client, so it is read back rather
    // than registered here.
    const clientId = await resolveClientId(service);
    if (!clientId) {
      return redirect(req, { heygen: "error", reason: "integration_not_configured" });
    }

    // Validate secure storage before exchanging the provider's single-use code.
    await validateCredentialEncryption();
    const bundle = await exchangeAuthorizationCode({
      code,
      codeVerifier: attempt.code_verifier,
      redirectUri: attempt.redirect_uri,
      clientId,
    });

    const identity = await fetchHeyGenIdentity(bundle.access_token, HEYGEN_ENDPOINTS.userInfo).catch(() => ({}));
    const existing = await getConnection(service, company.id);
    const authorizedUserIds = Array.from(
      new Set([...(existing ? existing.authorized_user_ids || [] : []), company.primary_contact_user_id].filter(Boolean))
    );

    const connection =
      existing ||
      (await upsertConnection(service, company.id, {
        status: "not_connected",
        authorized_user_ids: authorizedUserIds,
      }));

    const stored = await storeCredentials(service, connection, bundle, {
      status: "connected",
      connected_at: new Date().toISOString(),
      disconnected_at: null,
      authorized_user_ids: authorizedUserIds,
      account_label: identity.name || identity.email || "",
      account_email: identity.email || "",
      provider_account_id: identity.sub || "",
      last_error_at: null,
      last_error_code: null,
      last_error_message: null,
      audit: appendAudit(connection.audit, {
        action: "authorization_completed",
        actor_id: attempt.initiated_by,
        actor_name: attempt.initiated_by_name,
        status_from: connection.status,
        status_to: "connected",
        detail: identity.email ? `Authorized ${identity.email}` : "Authorized",
      }),
    });

    // Prove the grant actually works and record what the account can do.
    try {
      await verifyConnection(service, stored, { id: attempt.initiated_by, full_name: attempt.initiated_by_name });
      return redirect(req, { heygen: "connected" });
    } catch (verifyError) {
      return redirect(req, { heygen: "error", reason: verifyError.code || "verification_failed" });
    }
  } catch (error) {
    const errorCode = typeof error.code === "string" ? error.code : "authorization_failed";
    const message = sanitizeProviderMessage(error.providerMessage || error.message || "HeyGen sign-in could not be completed.");
    if (service && claimedAttempt) {
      await service.entities.CompanyIntegrationAuthAttempt.update(claimedAttempt.id, {
        status: "error",
        error_code: errorCode,
        error_message: message,
      }).catch(() => null);
      const existing = await getConnection(service, claimedAttempt.company_id).catch(() => null);
      if (existing) {
        await upsertConnection(service, claimedAttempt.company_id, {
          status: "connection_error",
          last_error_at: new Date().toISOString(),
          last_error_code: errorCode,
          last_error_message: message,
          audit: appendAudit(existing.audit, {
            action: "authorization_failed",
            status_from: existing.status,
            status_to: "connection_error",
            detail: errorCode,
          }),
        }).catch(() => null);
      }
    }
    return redirect(req, { heygen: "error", reason: errorCode });
  }
}