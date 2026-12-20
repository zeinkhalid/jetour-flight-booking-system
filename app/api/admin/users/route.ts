import { z } from "zod";

import { requireAdmin } from "@/lib/auth/admin";
import { hashPassword } from "@/lib/auth/password";
import { ApiError, handleError, ok, readJsonBody } from "@/lib/api/response";
import { connectDB } from "@/lib/mongodb";
import User, { USER_ROLES } from "@/models/User";

const createUserSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter full name").max(120),
    email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number")
      .optional()
      .or(z.literal("")),
    password: z.string().min(8, "Password must be at least 8 characters").max(200),
    role: z.enum(USER_ROLES).default("admin"),
  })
  .strict();

/** Admin-only: list accounts (never exposes passwordHash). */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    await connectDB();
    const role = new URL(request.url).searchParams.get("role");
    const filter = role === "admin" || role === "passenger" ? { role } : {};
    const users = await User.find(filter)
      .select("-passwordHash -__v")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    return ok(users);
  } catch (error) {
    return handleError(error, "GET_ADMIN_USERS_ERROR");
  }
}

/** Admin-only: provision a new staff/admin or passenger account. */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const input = await readJsonBody(request, createUserSchema, 4_096);
    await connectDB();

    const existing = await User.findOne({ email: input.email }).lean();
    if (existing) {
      throw new ApiError(
        409,
        "EMAIL_EXISTS",
        "An account with this email already exists. Promote it in the table below instead."
      );
    }

    const passwordHash = await hashPassword(input.password);
    const created = await User.create({
      fullName: input.fullName,
      email: input.email,
      phone: input.phone ?? "",
      passwordHash,
      role: input.role,
    });

    return ok(
      {
        _id: String(created._id),
        fullName: created.fullName,
        email: created.email,
        phone: created.phone ?? "",
        role: created.role,
        createdAt: created.createdAt,
      },
      201,
      input.role === "admin" ? "Staff admin account created." : "Passenger account created."
    );
  } catch (error) {
    return handleError(error, "CREATE_ADMIN_USER_ERROR");
  }
}
