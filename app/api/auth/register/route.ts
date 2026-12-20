import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";

import { ApiError, handleError, ok, readJsonBody } from "@/lib/api/response";
import { hashPassword } from "@/lib/auth/password";
import {
  USER_SESSION_COOKIE,
  USER_SESSION_TTL_SECONDS,
  createUserSessionToken,
  getSecret,
} from "@/lib/auth/session";
import { sendWelcomeEmail } from "@/lib/email/mailer";
import { connectDB } from "@/lib/mongodb";
import { enforceRateLimit } from "@/lib/rateLimit";
import User from "@/models/User";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200),
});

export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "register", 8, 15 * 60, { failClosed: true });
    const secret = getSecret();
    if (!secret) {
      throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Account registration is not configured.");
    }
    const input = await readJsonBody(request, registerSchema, 4_096);
    await connectDB();

    const existing = await User.findOne({ email: input.email }).lean();
    if (existing) {
      throw new ApiError(
        409,
        "EMAIL_EXISTS",
        "An account with that email already exists. Try signing in instead."
      );
    }

    const passwordHash = await hashPassword(input.password);
    // Role is ALWAYS hardcoded to "passenger" on public signup (never accepted from request).
    const user = await User.create({
      fullName: input.fullName,
      email: input.email,
      phone: input.phone ?? "",
      passwordHash,
      role: "passenger",
      lastLoginAt: new Date(),
    });

    const token = await createUserSessionToken(
      {
        uid: String(user._id),
        email: user.email,
        name: user.fullName,
        role: "passenger",
      },
      secret
    );
    (await cookies()).set(USER_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: USER_SESSION_TTL_SECONDS,
    });

    after(() =>
      sendWelcomeEmail({
        fullName: user.fullName,
        email: user.email,
      })
    );

    return ok(
      {
        id: String(user._id),
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
      201,
      "Account created."
    );
  } catch (error) {
    return handleError(error, "REGISTER_ERROR");
  }
}
