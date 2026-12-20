import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";

import { ApiError, handleError, ok, readJsonBody } from "@/lib/api/response";
import { verifyPassword } from "@/lib/auth/password";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  USER_SESSION_COOKIE,
  checkAdminPassword,
  createSessionToken,
  createUserSessionToken,
  getSecret,
} from "@/lib/auth/session";
import { sendSignInAlert } from "@/lib/email/mailer";
import { connectDB } from "@/lib/mongodb";
import { enforceRateLimit, getClientIp } from "@/lib/rateLimit";
import User from "@/models/User";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254).optional(),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  try {
    // Brute-force guard: 10 attempts per IP per 15 minutes (fails closed).
    await enforceRateLimit(request, "login", 10, 15 * 60, { failClosed: true });
    const secret = getSecret();
    if (!secret) {
      throw new ApiError(
        503,
        "AUTH_NOT_CONFIGURED",
        "Admin login is not configured on this server."
      );
    }

    const { email, password } = await readJsonBody(request, schema, 4_096);
    const cookieOpts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    };

    // Path 1: Role-Based Staff Account Login (email + password, requires role === "admin").
    if (email) {
      await connectDB();
      const user = await User.findOne({ email }).select("+passwordHash");
      const valid = await verifyPassword(password, user?.passwordHash);
      if (!user || !valid || user.role !== "admin") {
        throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid staff credentials.");
      }
      user.lastLoginAt = new Date();
      await user.save().catch(() => undefined);

      const token = await createUserSessionToken(
        { uid: String(user._id), email: user.email, name: user.fullName, role: "admin" },
        secret
      );
      (await cookies()).set(USER_SESSION_COOKIE, token, cookieOpts);
      const ip = getClientIp(request);
      const userAgent = request.headers.get("user-agent");
      after(() =>
        sendSignInAlert({
          fullName: user.fullName,
          email: user.email,
          ip,
          userAgent,
          portal: "Jetour Operations",
        })
      );
      return ok(null, 200, "Signed in to operations console.");
    }

    // Path 2: Break-glass Server Access Key (ADMIN_PASSWORD env var).
    if (!process.env.ADMIN_PASSWORD) {
      throw new ApiError(
        503,
        "AUTH_NOT_CONFIGURED",
        "Admin login is not configured on this server."
      );
    }
    if (!(await checkAdminPassword(password))) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Incorrect password.");
    }
    (await cookies()).set(SESSION_COOKIE, await createSessionToken(secret), cookieOpts);
    return ok(null, 200, "Signed in.");
  } catch (error) {
    return handleError(error, "LOGIN_ERROR");
  }
}
