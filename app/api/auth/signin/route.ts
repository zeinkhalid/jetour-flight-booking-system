import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";

import { ApiError, handleError, ok, readJsonBody } from "@/lib/api/response";
import { verifyPassword } from "@/lib/auth/password";
import {
  SESSION_TTL_SECONDS,
  USER_SESSION_COOKIE,
  USER_SESSION_TTL_SECONDS,
  createUserSessionToken,
  getSecret,
  type SessionRole,
} from "@/lib/auth/session";
import { sendSignInAlert } from "@/lib/email/mailer";
import { connectDB } from "@/lib/mongodb";
import { enforceRateLimit, getClientIp } from "@/lib/rateLimit";
import User from "@/models/User";

const signinSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  password: z.string().min(1, "Enter your password").max(200),
});

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "signin", 12, 15 * 60, { failClosed: true });
    const secret = getSecret();
    if (!secret) {
      throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Sign-in is not configured on this server.");
    }
    const { email, password } = await readJsonBody(request, signinSchema, 4_096);
    await connectDB();

    const user = await User.findOne({ email }).select("+passwordHash");
    const valid = await verifyPassword(password, user?.passwordHash);
    if (!user || !valid) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Incorrect email or password.");
    }

    user.lastLoginAt = new Date();
    await user.save().catch(() => undefined);

    const role: SessionRole = user.role === "admin" ? "admin" : "passenger";
    const token = await createUserSessionToken(
      {
        uid: String(user._id),
        email: user.email,
        name: user.fullName,
        role,
      },
      secret
    );
    (await cookies()).set(USER_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: role === "admin" ? SESSION_TTL_SECONDS : USER_SESSION_TTL_SECONDS,
    });

    const ip = getClientIp(request);
    const userAgent = request.headers.get("user-agent");
    after(() =>
      sendSignInAlert({
        fullName: user.fullName,
        email: user.email,
        ip,
        userAgent,
        portal: role === "admin" ? "Jetour Operations" : "Jetour",
      })
    );

    return ok(
      {
        id: String(user._id),
        email: user.email,
        fullName: user.fullName,
        phone: user.phone ?? "",
        role,
      },
      200,
      "Signed in."
    );
  } catch (error) {
    return handleError(error, "SIGNIN_ERROR");
  }
}
