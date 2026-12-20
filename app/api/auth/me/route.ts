import { handleError, ok } from "@/lib/api/response";
import { getSessionUser } from "@/lib/auth/admin";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

/** Returns the current signed-in user profile, or null when browsing as a guest. */
export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) return ok({ user: null });

    if (session.uid) {
      await connectDB();
      const doc = await User.findById(session.uid)
        .select("email fullName phone role")
        .lean<{ _id: unknown; email: string; fullName: string; phone?: string; role: "passenger" | "admin" } | null>();
      if (!doc) return ok({ user: null });
      return ok({
        user: {
          id: String(doc._id),
          email: doc.email,
          fullName: doc.fullName,
          phone: doc.phone ?? "",
          role: doc.role,
        },
      });
    }

    // Break-glass server admin session (ADMIN_PASSWORD without a DB user record).
    if (session.role === "admin") {
      return ok({
        user: {
          id: "admin",
          email: "",
          fullName: "Operations Admin",
          phone: "",
          role: "admin" as const,
        },
      });
    }
    return ok({ user: null });
  } catch (error) {
    return handleError(error, "AUTH_ME_ERROR");
  }
}
