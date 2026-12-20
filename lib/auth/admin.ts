import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api/response";
import {
  SESSION_COOKIE,
  USER_SESSION_COOKIE,
  getSecret,
  readSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./session";

/** Returns the signed-in user (passenger or admin) from the session cookie, or null. */
export async function getSessionUser(): Promise<SessionPayload | null> {
  const store = await cookies();
  const secret = getSecret();
  if (!secret) return null;
  const userSession = await readSessionToken(store.get(USER_SESSION_COOKIE)?.value, secret);
  if (userSession) return userSession;
  const adminSession = await readSessionToken(store.get(SESSION_COOKIE)?.value, secret);
  return adminSession;
}

/** Authoritative guard for authenticated user endpoints (passenger or admin). */
export async function requireUser(): Promise<SessionPayload> {
  const user = await getSessionUser();
  if (!user || !user.uid || !user.email) {
    throw new ApiError(401, "UNAUTHORIZED", "Please sign in to continue.");
  }
  return user;
}

/** True when either an RBAC admin user session or a valid admin break-glass cookie is present. */
export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const secret = getSecret();
  if (!secret) return false;
  if (await verifySessionToken(store.get(SESSION_COOKIE)?.value, secret)) return true;
  return verifySessionToken(store.get(USER_SESSION_COOKIE)?.value, secret);
}

/** Authoritative check for admin route handlers. Throws a 401/403 ApiError. */
export async function requireAdmin(): Promise<void> {
  if (await isAdmin()) return;
  const user = await getSessionUser();
  if (user) {
    throw new ApiError(403, "FORBIDDEN", "Admin permissions required.");
  }
  throw new ApiError(401, "UNAUTHORIZED", "Admin authentication required.");
}

/** Authoritative guard for admin *pages* (the proxy only gates optimistically). */
export async function assertAdminPage(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
