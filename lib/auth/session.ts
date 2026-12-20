/**
 * Signed-cookie sessions using Web Crypto (works in both Edge proxy.ts and Node
 * route handlers). Supports both passenger and admin RBAC sessions, failing closed
 * if the signing secret is missing or too short.
 */
export const SESSION_COOKIE = "jetour_admin";
export const USER_SESSION_COOKIE = "jetour_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8;
export const USER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionRole = "passenger" | "admin";

export type SessionPayload = {
  exp: number;
  role: SessionRole;
  uid?: string;
  email?: string;
  name?: string;
};

const enc = new TextEncoder();

function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (const b of arr) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeB64url(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function getSecret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

/** Creates an admin session token (backward-compatible signature). */
export async function createSessionToken(
  secret: string,
  now = Date.now()
): Promise<string> {
  const payload = b64url(
    enc.encode(JSON.stringify({ exp: now + SESSION_TTL_SECONDS * 1000, role: "admin" }))
  );
  return `${payload}.${await hmac(secret, payload)}`;
}

/** Creates a signed RBAC user session token (passenger or admin). */
export async function createUserSessionToken(
  user: { uid: string; email: string; name: string; role: SessionRole },
  secret: string,
  now = Date.now()
): Promise<string> {
  const ttl = user.role === "admin" ? SESSION_TTL_SECONDS : USER_SESSION_TTL_SECONDS;
  const payload = b64url(
    enc.encode(
      JSON.stringify({
        uid: user.uid,
        email: user.email,
        name: user.name,
        role: user.role,
        exp: now + ttl * 1000,
      })
    )
  );
  return `${payload}.${await hmac(secret, payload)}`;
}

/** Verifies signature + expiration and returns the decoded session payload, or null. */
export async function readSessionToken(
  token: string | undefined,
  secret: string | null,
  now = Date.now()
): Promise<SessionPayload | null> {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  if (!timingSafeEqual(sig, await hmac(secret, payload))) return null;
  try {
    const parsed = JSON.parse(decodeB64url(payload)) as Partial<SessionPayload>;
    if (typeof parsed.exp !== "number" || !Number.isFinite(parsed.exp) || parsed.exp <= now) {
      return null;
    }
    const role: SessionRole = parsed.role === "passenger" ? "passenger" : "admin";
    return {
      exp: parsed.exp,
      role,
      uid: typeof parsed.uid === "string" ? parsed.uid : undefined,
      email: typeof parsed.email === "string" ? parsed.email : undefined,
      name: typeof parsed.name === "string" ? parsed.name : undefined,
    };
  } catch {
    return null;
  }
}

/** Verifies that a token is a valid, unexpired ADMIN session token. */
export async function verifySessionToken(
  token: string | undefined,
  secret: string | null,
  now = Date.now()
): Promise<boolean> {
  const session = await readSessionToken(token, secret, now);
  return session !== null && session.role === "admin";
}

/** Constant-time password check against ADMIN_PASSWORD (server break-glass access). */
export async function checkAdminPassword(input: string): Promise<boolean> {
  const expected = process.env.ADMIN_PASSWORD;
  const secret = getSecret();
  if (!expected || !secret) return false;
  return timingSafeEqual(await hmac(secret, input), await hmac(secret, expected));
}
