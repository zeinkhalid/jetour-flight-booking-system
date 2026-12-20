import { cookies } from "next/headers";

import { ok } from "@/lib/api/response";
import { SESSION_COOKIE, USER_SESSION_COOKIE } from "@/lib/auth/session";

export async function POST() {
  const store = await cookies();
  const clearOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
  store.set(SESSION_COOKIE, "", clearOpts);
  store.set(USER_SESSION_COOKIE, "", clearOpts);
  return ok(null, 200, "Signed out.");
}
