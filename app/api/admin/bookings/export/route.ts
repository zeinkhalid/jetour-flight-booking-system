import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/admin";
import { handleError } from "@/lib/api/response";
import { connectDB } from "@/lib/mongodb";
import Booking from "@/models/Booking";

/** Neutralizes spreadsheet formula injection (DDE) and RFC-4180-escapes CSV cells. */
function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Admin-only passenger & booking manifest export (CSV). */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    await connectDB();

    const status = new URL(request.url).searchParams.get("status");
    const filter =
      status && ["Pending", "Confirmed", "Cancelled"].includes(status)
        ? { status }
        : {};

    const rows = await Booking.find(filter)
      .select("-idempotencyKey -__v")
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();

    const headers = [
      "Booking Reference",
      "Status",
      "Check-In",
      "Flight No",
      "Route",
      "Departure Date",
      "Departure Time",
      "Cabin",
      "Fare Tier",
      "Seats",
      "Gate",
      "Lead Passenger",
      "Additional Passengers",
      "Email",
      "Phone",
      "Passengers",
      "Total (PHP)",
      "Payment Method",
      "Payment Status",
      "Booked At (UTC)",
    ];

    const lines = [
      headers.map(csvCell).join(","),
      ...rows.map((b) =>
        [
          b.bookingReference,
          b.status,
          b.checkedInAt ? "Checked in" : "Not checked in",
          b.flightNo,
          b.route,
          b.departureDate,
          b.departureTime,
          b.classType,
          b.fareTier ?? "Lite",
          Array.isArray(b.selectedSeats) ? b.selectedSeats.join(" ") : "",
          b.boardingGate ?? "",
          b.fullName,
          Array.isArray(b.additionalPassengers) ? b.additionalPassengers.join("; ") : "",
          b.email,
          b.phone,
          b.passengers,
          b.totalAmount,
          b.paymentMethod ?? "Airport counter",
          b.paymentStatus ?? "Pay later",
          b.createdAt ? new Date(b.createdAt as Date).toISOString() : "",
        ]
          .map(csvCell)
          .join(",")
      ),
    ];

    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(lines.join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="jetour-manifest-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleError(error, "EXPORT_BOOKINGS_ERROR");
  }
}
