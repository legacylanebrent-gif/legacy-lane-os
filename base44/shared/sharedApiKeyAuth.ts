// Shared-key authentication for inbound endpoints.
//
// A request is accepted when the key it presents matches EITHER:
//   1. the environment secret the endpoint has always used, or
//   2. any ACTIVE SharedApiKey record for that purpose.
//
// Both checks run, so adding a key in the admin never disables the existing
// one, and revoking a key in the admin never disables the environment secret.
// Nothing here writes to a record on a failed attempt.

const PURPOSE_ENV_SECRET = {
  houszu_lead_intake: 'HOUSZU_SHARED_API_KEY',
};

export const SHARED_KEY_PURPOSES = Object.keys(PURPOSE_ENV_SECRET);

const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0) return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

// Returns the environment secret name an endpoint accepts for a purpose.
export function envSecretNameFor(purpose) {
  return PURPOSE_ENV_SECRET[purpose] || null;
}

// Returns { ok, via, recordId } — via is 'environment' or 'stored' or null.
export async function authenticateSharedKey(service, presentedKey, purpose) {
  if (!presentedKey || typeof presentedKey !== 'string') return { ok: false, via: null, recordId: null };

  const envName = PURPOSE_ENV_SECRET[purpose];
  const envValue = envName ? Deno.env.get(envName) || '' : '';
  if (envValue && safeEqual(presentedKey, envValue)) {
    return { ok: true, via: 'environment', recordId: null };
  }

  const page = await service.entities.SharedApiKey.filter(
    { purpose, status: 'active' },
    { limit: 50 }
  );
  const keys = page?.items || [];
  const match = keys.find((record) => safeEqual(presentedKey, record.key_value || ''));
  if (!match) return { ok: false, via: null, recordId: null };

  return { ok: true, via: 'stored', recordId: match.id };
}

// Records that a stored key was used. Never throws into the caller: a logging
// failure must not reject a request that already authenticated.
export async function markSharedKeyUsed(service, recordId) {
  if (!recordId) return;
  try {
    await service.entities.SharedApiKey.update(recordId, { last_used_at: new Date().toISOString() });
  } catch (_error) {
    // usage tracking is informational only
  }
}

// Whether an endpoint has any credential configured at all. Used to tell an
// operator the endpoint is not set up yet rather than answering "unauthorized".
export async function hasAnySharedKey(service, purpose) {
  const envName = PURPOSE_ENV_SECRET[purpose];
  if (envName && Deno.env.get(envName)) return true;
  const page = await service.entities.SharedApiKey.filter({ purpose, status: 'active' }, { limit: 1 });
  return (page?.items || []).length > 0;
}