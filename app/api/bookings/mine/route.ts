import { handleError, ok } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/admin";
import { toPublicBooking } from "@/lib/bookings/serialize";
import { connectDB } from "@/lib/mongodb";
import Booking from "@/models/Booking";

/** Returns all reservations linked to the signed-in user's account or email. */
export async function GET() {
  try {
    const user = await requireUser();
    await connectDB();
    const bookings = await Booking.find({
      $or: [{ userId: user.uid }, { email: user.email }],
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return ok(bookings.map((b) => toPublicBooking(b)));
  } catch (error) {
    return handleError(error, "GET_MY_BOOKINGS_ERROR");
  }
}
