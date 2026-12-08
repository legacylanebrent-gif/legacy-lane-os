import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { randomToken, pkceChallenge, validateCredentialEncryption } from "../../shared/integrationCrypto.ts";
import {
  HEYGEN_ENDPOINTS,
  heygenConfig,
  resolveClientId,
  providerGate,
  resolveCompanyAuthority,
  canManage,
  getConnection,
  upsertConnection,
  appendAudit,
} from "../../shared/heygenService.ts";

// Starts a company-scoped HeyGen authorization attempt.
// Creates the single-use state + PKCE pair, records the attempt, and returns the
// provider's authorization URL. The browser never receives a client secret or token.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const authorityResult = await resolveCompanyAuthority(base44.asServiceRole, user, body.companyId || null);
    if (authorityResult.error) {
      return Response.json({ error: authorityResult.error }, { status: authorityResult.status });
    }
    if (!canManage(authorityResult.authority)) {
      return Response.json(
        { error: { code: "not_company_manager", message: "Only the company owner or an administrator can connect HeyGen" } },
        { status: 403 }
      );
    }

    const gate = providerGate();
    if (gate.blocked) {
      return Response.json({ blocked: true, gate }, { status: 409 });
    }

    const config = heygenConfig();
    if (!config.encryptionReady) {
      return Response.json(
        {
          error: { code: "integration_not_configured", message: "HeyGen needs a token-encryption secret containing at least 32 random characters." },
          missing: ["HEYGEN_TOKEN_ENCRYPTION_KEY"],
        },
        { status: 503 }
      );
    }

    // This app's own OAuth client id: the URL of its public client-metadata document.
    // HeyGen fetches that document to learn the callback it may return to, so the
    // registered callback is this app's own rather than a shared client's.
    const clientId = resolveClientId();
    if (!clientId) {
      return Response.json(
        { error: { code: "integration_not_configured", message: "HeyGen client identity is unavailable" } },
        { status: 503 }
      );
    }

    await validateCredentialEncryption();

    const company = authorityResult.company;
    const state = randomToken(32);
    const codeVerifier = randomToken(48);
    const challenge = await pkceChallenge(codeVerifier);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await base44.asServiceRole.entities.CompanyIntegrationAuthAttempt.create({
      state,
      provider: "heygen",
      company_id: company.id,
      initiated_by: user.id,
      initiated_by_name: user.full_name || user.email || "",
      code_verifier: codeVerifier,
      redirect_uri: config.redirectUri,
      expires_at: expiresAt,
      status: "pending",
    });

    const existing = await getConnection(base44.asServiceRole, company.id);
    await upsertConnection(base44.asServiceRole, company.id, {
      status: "authorization_pending",
      authorized_user_ids: Array.from(
        new Set([...(existing ? existing.authorized_user_ids || [] : []), company.primary_contact_user_id || user.id])
      ),
      audit: appendAudit(existing ? existing.audit : [], {
        action: "authorization_started",
        actor_id: user.id,
        actor_name: user.full_name || user.email || "",
        status_from: existing ? existing.status : "not_connected",
        status_to: "authorization_pending",
      }),
    });

    const authorizeUrl = new URL(HEYGEN_ENDPOINTS.authorize);
    authorizeUrl.searchParams.set("response_type", "code");
    authorizeUrl.searchParams.set("client_id", clientId);
    authorizeUrl.searchParams.set("redirect_uri", config.redirectUri);
    authorizeUrl.searchParams.set("scope", HEYGEN_ENDPOINTS.scope);
    authorizeUrl.searchParams.set("state", state);
    authorizeUrl.searchParams.set("code_challenge", challenge);
    authorizeUrl.searchParams.set("code_challenge_method", "S256");

    return Response.json({
      blocked: false,
      authorizeUrl: authorizeUrl.toString(),
      expiresAt,
      company: { id: company.id, name: company.display_name || company.legal_name || "" },
    });
  } catch (error) {
    return Response.json({ error: { code: error.code || "unexpected_error", message: error.message } }, { status: 500 });
  }
}