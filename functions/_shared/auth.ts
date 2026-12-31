export type Env = { DB: any; STREAM_API_TOKEN?: string; CF_ACCOUNT_ID?: string; MEDIA?: any };

const encoder = new TextEncoder();
const ITERATIONS = 310000;
const SESSION_DAYS = 30;

export function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Content-Type", "application/json; charset=utf-8");
  responseHeaders.set("Cache-Control", "no-store, max-age=0");
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  return new Response(JSON.stringify(data), { status, headers: responseHeaders });
}

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toBase64Url(new Uint8Array(digest));
}

async function derivePassword(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: ITERATIONS },
    key,
    256
  );
  return toBase64Url(new Uint8Array(bits));
}

export async function hashPassword(password: string) {
  const salt = toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await derivePassword(password, salt) };
}

export async function verifyPassword(password: string, salt: string, expected: string) {
  if (!salt || !expected) return false;
  const actual = await derivePassword(password, salt);
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < actual.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

export async function createSession(userId: string) {
  const token = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  return { token, tokenHash, expires };
}

export async function hashSessionToken(token: string) {
  return sha256(token);
}

export function sessionCookie(token: string, maxAge = SESSION_DAYS * 86400) {
  return `amanda_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function readSessionToken(request: Request) {
  const cookie = request.headers.get("Cookie") || "";
  const entry = cookie.split(";").map(part => part.trim()).find(part => part.startsWith("amanda_session="));
  return entry ? entry.slice("amanda_session=".length) : "";
}

export async function currentUser(request: Request, env: Env) {
  const token = readSessionToken(request);
  if (!token) return null;
  const tokenHash = await sha256(token);
  return await env.DB.prepare(
    "SELECT u.id, u.username, u.display_name, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?"
  ).bind(tokenHash, new Date().toISOString()).first();
}

export async function requireUser(request: Request, env: Env) {
  return (await currentUser(request, env)) || null;
}
