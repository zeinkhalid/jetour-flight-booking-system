import mongoose from "mongoose";
import { z } from "zod";

import { getSessionUser, requireAdmin } from "@/lib/auth/admin";
import { ApiError, handleError, ok, readJsonBody } from "@/lib/api/response";
import { connectDB } from "@/lib/mongodb";
import User, { USER_ROLES } from "@/models/User";

type RouteContext = { params: Promise<{ id: string }> };

const patchRoleSchema = z
  .object({
    role: z.enum(USER_ROLES),
  })
  .strict();

/** Admin-only: promote a passenger to admin or revoke admin privileges with lockout safeguards. */
export async function PATCH(request: Request, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(404, "USER_NOT_FOUND", "User not found.");
    }
    const { role } = await readJsonBody(request, patchRoleSchema, 2_048);
    await connectDB();

    const target = await User.findById(id).select("-passwordHash -__v");
    if (!target) {
      throw new ApiError(404, "USER_NOT_FOUND", "User not found.");
    }

    if (target.role === role) {
      return ok(target, 200, `User already has the ${role} role.`);
    }

    // Safeguard 1: An operator cannot revoke their own admin role mid-session.
    const session = await getSessionUser();
    if (session?.uid && session.uid === String(target._id) && role !== "admin") {
      throw new ApiError(
        409,
        "SELF_DEMOTION_BLOCKED",
        "You cannot revoke your own admin permissions while signed in."
      );
    }

    // Safeguard 2: Never allow removing the last database admin account.
    if (target.role === "admin" && role !== "admin") {
      const remainingAdmins = await User.countDocuments({
        role: "admin",
        _id: { $ne: target._id },
      });
      if (remainingAdmins === 0) {
        throw new ApiError(
          409,
          "LAST_ADMIN",
          "Cannot revoke the last remaining admin account."
        );
      }
    }

    target.role = role;
    await target.save();

    return ok(
      {
        _id: String(target._id),
        fullName: target.fullName,
        email: target.email,
        phone: target.phone ?? "",
        role: target.role,
        lastLoginAt: target.lastLoginAt,
        createdAt: target.createdAt,
      },
      200,
      role === "admin" ? "Admin role granted." : "Admin role revoked."
    );
  } catch (error) {
    return handleError(error, "UPDATE_ADMIN_USER_ERROR");
  }
}
