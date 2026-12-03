const LIVE_ORIGIN = "https://skunklaofficial.com";
export const EDITOR_PATH = "/admin/editor";
export const POPUP_STATE = "skunkla_oauth_state";
export const TAB_STATE = "__Secure-skunkla_editor_oauth_state";
export const HANDOFF = "__Secure-skunkla_editor_handoff";
const HANDOFF_PATH = "/api/editor-oauth-result";
const HANDOFF_SECONDS = 60;
const encoder = new TextEncoder();

export function oauthOrigin(request, env) {
  const origin = new URL(request.url).origin;
  return origin === (env.EDITOR_OAUTH_ORIGIN || LIVE_ORIGIN) ? origin : null;
}

export function cookieValue(request, name) {
  const entry = (request.headers.get("Cookie") || "").split(";")
    .map(value => value.trim()).find(value => value.startsWith(name + "="));
  return entry?.slice(name.length + 1);
}

export function oauthCookie(name, value, age) {
  const handoff = name === HANDOFF;
  const path = handoff ? HANDOFF_PATH : "/api";
  const sameSite = handoff ? "Strict" : "Lax";
  return `${name}=${value}; HttpOnly; Secure; SameSite=${sameSite}; Path=${path}; Max-Age=${age}`;
}

async function handoffKey(secret) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({
    name: "HKDF", hash: "SHA-256",
    salt: encoder.encode("skunkla-editor"),
    info: encoder.encode("github-oauth-handoff-v1"),
  }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

function encode(value) {
  return btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(value) {
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), char => char.charCodeAt(0));
}

export async function sealHandoff(token, secret, origin) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const payload = encoder.encode(JSON.stringify({ token, expires: Date.now() + HANDOFF_SECONDS * 1000 }));
  const ciphertext = await crypto.subtle.encrypt({
    name: "AES-GCM", iv, additionalData: encoder.encode(origin),
  }, await handoffKey(secret), payload);
  return oauthCookie(HANDOFF, encode(iv) + "." + encode(new Uint8Array(ciphertext)), HANDOFF_SECONDS);
}

export async function openHandoff(value, secret, origin) {
  if (!/^[\w-]{16}\.[\w-]{1,4000}$/.test(value)) return null;
  try {
    const [iv, ciphertext] = value.split(".").map(decode);
    const plaintext = await crypto.subtle.decrypt({
      name: "AES-GCM", iv, additionalData: encoder.encode(origin),
    }, await handoffKey(secret), ciphertext);
    const { token, expires } = JSON.parse(new TextDecoder().decode(plaintext));
    return typeof token === "string" && Number.isFinite(expires) && expires > Date.now() ? token : null;
  } catch {
    return null;
  }
}
