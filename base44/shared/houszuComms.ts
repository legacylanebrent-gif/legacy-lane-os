// ─────────────────────────────────────────────────────────────
// houszuComms.ts — ESTATESALEN's single server-side client for the
// HouszuOS Canonical Communications Gateway (contract v1.8.0).
//
// SERVER-SIDE ONLY. The partner service credential and the end-user
// assertion are secrets and must never reach a browser bundle.
//
// Two authorization layers, both required:
//   1. the partner service credential proves WHICH APPLICATION is calling;
//   2. a short-lived user assertion proves WHICH END USER a call is about.
// The assertion is minted server-side only, after a person authorized
// ESTATESALEN from their own HouszuOS session. A partner credential plus a
// canonical user id is never sufficient — the gateway enforces that.
// ─────────────────────────────────────────────────────────────

import { secrets } from "base44:runtime";

export const PARTNER_APP_NAME = "ESTATESALEN";
export const APP_KEY_NAME = "estatesalen";
export const HOUSZU_ORIGIN_URL = "https://houszu.com";
export const AUTH_PATH = "/partner/authorize";
export const API_CONTRACT_VERSION = "1.8.0";

const GATEWAY_ENDPOINT = "https://houszuos.base44.app/functions/savorStylePartnerApi";

// End-user operations this application may proxy. Anything else is refused
// before a request is made.
export const USER_OPERATIONS = [
  "communications_bootstrap",
  "conversations_list",
  "conversations_create",
  "conversations_get",
  "messages_list",
  "messages_send",
  "conversations_read",
  "notifications_list",
  "notifications_read",
  "notifications_read_all",
  "notifications_dismiss",
  "unread_counts",
  "preferences_get",
  "preferences_update",
  "events_publish",
  "links_resolve",
  "attachments_authorize",
];

// The gateway's approved application-generated system event types, read from
// the live contract. Anything outside this list is refused with SCOPE_FORBIDDEN.
export const SYSTEM_EVENT_TYPES = [
  "estate_sale.published",
  "estate_sale.starting_soon",
  "estate_sale.date_changed",
  "open_house.reminder",
  "saved_property.updated",
  "investor.opportunity",
  "business_claim.approved",
  "agent.assigned",
  "service_request.updated",
  "estimate.available",
  "subscription.reminder",
  "coaching.task_completed",
];

export function commsError(code, message, status, retryable) {
  const err = new Error(message || code || "Houszu communications error");
  err.code = code || "COMMS_ERROR";
  err.status = status || 0;
  err.retryable = retryable === true;
  return err;
}

// One place where the partner credential is read. Never returned, logged or
// forwarded to a browser.
export async function callPartnerApi(operation, payload = {}, timeoutMs = 15000) {
  const token = secrets.get("HOUSZU_PARTNER_SERVICE_TOKEN") || "";
  if (!token) throw commsError("PARTNER_CREDENTIAL_MISSING", "The Houszu partner credential is not configured.", 0, false);

  let res;
  try {
    res = await fetch(GATEWAY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ operation, ...payload }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw commsError("NETWORK_ERROR", "Could not reach the Houszu gateway: " + e.message, 0, true);
  }

  let body = null;
  try { body = await res.json(); } catch { body = null; }

  if (!res.ok || body?.ok === false) {
    const err = body?.error || {};
    throw commsError(err.code || "GATEWAY_ERROR", err.message || "Houszu gateway error", res.status, err.retryable);
  }
  return body?.data ?? null;
}

// Resolution only — it authorizes nothing. An email is a reconciliation
// attribute, never proof of identity.
export async function resolveCanonicalUser({ email, canonicalUserId }) {
  const payload = {};
  if (canonicalUserId) payload.canonical_user_id = canonicalUserId;
  else if (email) payload.email = String(email).trim().toLowerCase();
  else throw commsError("INVALID_REQUEST", "An email or canonical user id is required.", 400, false);
  return callPartnerApi("resolve_user", payload);
}

// Short-lived per-user assertion, minted from our server only, cached for its
// lifetime minus a safety margin. A cold start simply mints again.
const sessionCache = new Map();

export async function mintUserSession(canonicalUserId, localUserId) {
  if (!canonicalUserId) throw commsError("INVALID_REQUEST", "A canonical user id is required to mint a session.", 400, false);
  const cached = sessionCache.get(canonicalUserId);
  if (cached && cached.expiresAt > Date.now() + 30000) return cached.userSession;

  const minted = await callPartnerApi("session_mint", {
    canonical_user_id: canonicalUserId,
    local_user_id: localUserId || "",
  });
  if (!minted?.user_session) {
    throw commsError("ASSERTION_UNAVAILABLE", "The gateway did not return an end-user assertion.", 0, true);
  }
  sessionCache.set(canonicalUserId, {
    userSession: minted.user_session,
    expiresAt: Date.parse(minted.expires_at) || Date.now() + 240000,
  });
  return minted.user_session;
}

export function clearCachedSession(canonicalUserId) {
  if (canonicalUserId) sessionCache.delete(canonicalUserId);
  else sessionCache.clear();
}

// An end-user operation always carries the assertion minted for that user.
export async function callAsUser(operation, payload, canonicalUserId, localUserId) {
  if (!USER_OPERATIONS.includes(operation)) {
    throw commsError("UNKNOWN_OPERATION", "That operation is not available to app users.", 400, false);
  }
  const session = await mintUserSession(canonicalUserId, localUserId);
  try {
    return await callPartnerApi(operation, { ...payload, user_session: session });
  } catch (err) {
    // A dead assertion is recoverable once: mint a fresh one and retry.
    if (err.code === "ASSERTION_EXPIRED" || err.code === "ASSERTION_INVALID") {
      sessionCache.delete(canonicalUserId);
      const fresh = await mintUserSession(canonicalUserId, localUserId);
      return callPartnerApi(operation, { ...payload, user_session: fresh });
    }
    throw err;
  }
}

// The branded consent flow. redirect_uri must be the exact callback this
// application registered for ESTATESALEN.
export function buildAuthorizeUrl(state, redirectUri) {
  const params = new URLSearchParams();
  params.set("partner_app", PARTNER_APP_NAME);
  params.set("app_key", APP_KEY_NAME);
  params.set("redirect_uri", redirectUri);
  params.set("state", state);
  params.set("scope", "all");
  return HOUSZU_ORIGIN_URL + AUTH_PATH + "?" + params.toString();
}

// Redeem the single-use authorization code the person approved on the branded
// consent screen. Requires the partner credential; no user session exists yet.
// The identical redirect_uri sent to the consent screen is REQUIRED on exchange
// (contract 1.8.0): the gateway refuses a callback that was not the approved one.
export async function exchangeAuthorizationCode(code, state, redirectUri) {
  return callPartnerApi("authorization_exchange", { code, state, redirect_uri: redirectUri });
}