import { secrets } from "base44:runtime";

// Credential encryption at rest for company integration tokens.
// AES-256-GCM with a random IV per record. The company id + provider are passed as
// additional authenticated data, so a ciphertext copied onto another company's record
// fails to decrypt instead of silently working.

const PREFIX = "v1";

function readSecret(name) {
  try {
    const value = secrets.get(name);
    return value ? String(value).trim() : null;
  } catch {
    return null;
  }
}

function toBase64(bytes) {
  const view = new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < view.length; i += 1) binary += String.fromCharCode(view[i]);
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function importKey() {
  const raw = readSecret("HEYGEN_TOKEN_ENCRYPTION_KEY");
  if (!raw) return null;
  const bytes = fromBase64(raw);
  if (bytes.length !== 32) throw new Error("credential_encryption_key_invalid");
  return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export function encryptionConfigured() {
  return Boolean(readSecret("HEYGEN_TOKEN_ENCRYPTION_KEY"));
}

export async function encryptCredentials(payload, aad) {
  const key = await importKey();
  if (!key) throw new Error("credential_encryption_not_configured");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(aad) },
    key,
    new TextEncoder().encode(JSON.stringify(payload))
  );
  return `${PREFIX}:${toBase64(iv)}:${toBase64(ciphertext)}`;
}

export async function decryptCredentials(value, aad) {
  if (!value) return null;
  const parts = String(value).split(":");
  if (parts.length !== 3 || parts[0] !== PREFIX) throw new Error("credential_ciphertext_malformed");
  const key = await importKey();
  if (!key) throw new Error("credential_encryption_not_configured");
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(parts[1]), additionalData: new TextEncoder().encode(aad) },
    key,
    fromBase64(parts[2])
  );
  return JSON.parse(new TextDecoder().decode(plaintext));
}

export function randomToken(byteLength = 32) {
  return toBase64(crypto.getRandomValues(new Uint8Array(byteLength)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function pkceChallenge(verifier) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return toBase64(digest).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}