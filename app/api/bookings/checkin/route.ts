import { handleError, ok, readJsonBody } from "@/lib/api/response";
import { toPublicBooking } from "@/lib/bookings/serialize";
import { checkInBooking } from "@/lib/bookings/service";
import { enforceRateLimit } from "@/lib/rateLimit";
import { bookingLookupSchema } from "@/lib/validation/booking";

/**
 * Online passenger check-in: requires BOTH reference and email.
 * Assigns cabin seats (if unselected), gate, boarding group, and sequence number.
 */
export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "checkin", 20, 10 * 60);
    const { reference, email } = await readJsonBody(request, bookingLookupSchema, 4_096);
    const { booking, alreadyCheckedIn } = await checkInBooking(reference, email);
    return ok(
      toPublicBooking(booking),
      200,
      alreadyCheckedIn ? "Already checked in." : "Check-in complete. Your boarding pass is ready."
    );
  } catch (error) {
    return handleError(error, "CHECKIN_BOOKING_ERROR");
  }
}
