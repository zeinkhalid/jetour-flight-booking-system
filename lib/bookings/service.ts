import { randomInt } from "node:crypto";

import { ApiError, isDuplicateKeyError } from "@/lib/api/response";
import { connectDB } from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Flight from "@/models/Flight";
import type { BookingInput } from "@/lib/validation/booking";

import {
  boardingGroupFor,
  computeFareBreakdown,
  type FareTier,
} from "./pricing";
import { paymentStatusFor } from "./payment";
import { generateBookingReference } from "./reference";
import {
  assignGate,
  autoAssignSeats,
  computeBoardingTime,
  isValidSeatForCabin,
  type CabinClass,
} from "./seats";
import { SEAT_HOLDING, canTransition, type BookingStatus } from "./status";

const MAX_REFERENCE_ATTEMPTS = 5;

function matchesIdempotentBooking(
  existing: { email?: unknown; flightNo?: unknown; passengers?: unknown },
  input: BookingInput
): boolean {
  return (
    String(existing.email ?? "").toLowerCase() === input.email &&
    String(existing.flightNo ?? "").toUpperCase() === input.flightNo &&
    Number(existing.passengers) === input.passengers
  );
}

const idempotencyConflict = () =>
  new ApiError(
    409,
    "IDEMPOTENCY_CONFLICT",
    "This booking request key was already used for a different booking."
  );

/**
 * Creates a booking. Both seat inventory (`availableSeats`) and specific physical
 * cabin seats (`occupiedSeats`) are reserved in a single atomic conditional update
 * (never read-then-write), so concurrent requests cannot oversell or double-book a seat.
 * If the booking insert fails, both inventory and physical seats are released.
 */
export async function createBooking(
  input: BookingInput,
  ctx: { userId?: string } = {}
) {
  await connectDB();

  if (input.idempotencyKey) {
    const existing = await Booking.findOne({
      idempotencyKey: input.idempotencyKey,
    });
    if (existing) {
      if (!matchesIdempotentBooking(existing, input)) throw idempotencyConflict();
      return { booking: existing, created: false };
    }
  }

  const selectedSeats = (input.selectedSeats ?? []).map((s) => s.toUpperCase());
  const fareTier: FareTier = input.fareTier ?? "Lite";

  // Atomic conditional reservation of both seat count and physical cabin seats.
  const flightFilter: Record<string, unknown> = {
    flightNo: input.flightNo,
    status: "Scheduled",
    availableSeats: { $gte: input.passengers },
  };
  const flightUpdate: Record<string, unknown> = {
    $inc: { availableSeats: -input.passengers },
  };
  if (selectedSeats.length > 0) {
    flightFilter.occupiedSeats = { $nin: selectedSeats };
    flightUpdate.$addToSet = { occupiedSeats: { $each: selectedSeats } };
  }

  const flight = await Flight.findOneAndUpdate(flightFilter, flightUpdate, {
    new: true,
  });

  if (!flight) {
    const known = await Flight.findOne({ flightNo: input.flightNo });
    if (!known) throw new ApiError(404, "FLIGHT_NOT_FOUND", "Flight not found.");
    if (known.status !== "Scheduled") {
      throw new ApiError(
        409,
        "FLIGHT_UNAVAILABLE",
        `This flight is ${String(known.status).toLowerCase()} and cannot be booked.`
      );
    }
    if (selectedSeats.length > 0) {
      const taken = new Set(
        ((known.occupiedSeats as string[] | undefined) ?? []).map((s) => s.toUpperCase())
      );
      const conflicts = selectedSeats.filter((s) => taken.has(s));
      if (conflicts.length > 0) {
        throw new ApiError(
          409,
          "SEAT_TAKEN",
          `Seat${conflicts.length === 1 ? "" : "s"} ${conflicts.join(", ")} ${conflicts.length === 1 ? "was" : "were"} just taken. Please pick another seat.`
        );
      }
    }
    throw new ApiError(
      409,
      "INSUFFICIENT_SEATS",
      `Only ${known.availableSeats} seat(s) left on this flight.`
    );
  }

  const release = () => {
    const rollback: Record<string, unknown> = {
      $inc: { availableSeats: input.passengers },
    };
    if (selectedSeats.length > 0) {
      rollback.$pull = { occupiedSeats: { $in: selectedSeats } };
    }
    return Flight.updateOne({ _id: flight._id }, rollback);
  };

  // Validate selected seats belong to this flight's actual cabin layout.
  const cabin = (flight.classType as CabinClass) || "Economy";
  if (selectedSeats.length > 0) {
    const invalid = selectedSeats.filter((s) => !isValidSeatForCabin(s, cabin));
    if (invalid.length > 0) {
      await release();
      throw new ApiError(
        400,
        "INVALID_SEAT",
        `Seat${invalid.length === 1 ? "" : "s"} ${invalid.join(", ")} ${invalid.length === 1 ? "is" : "are"} not valid for ${cabin} cabin.`
      );
    }
  }

  const fareBreakdown = computeFareBreakdown({
    unitPrice: flight.price,
    passengers: input.passengers,
    fareTier,
    cabin,
    selectedSeats,
  });
  const paymentStatus = paymentStatusFor(input.paymentMethod);
  const now = new Date();
  const auditLog = [
    {
      event: "BOOKING_CREATED",
      actor: "passenger" as const,
      detail: `${input.passengers} passenger${input.passengers === 1 ? "" : "s"} · ${fareTier} fare${selectedSeats.length ? ` · Seats ${selectedSeats.join(", ")}` : ""}`,
      at: now,
    },
    ...(paymentStatus === "Paid"
      ? [
          {
            event: "PAYMENT_CONFIRMED",
            actor: "system" as const,
            detail: `Paid via ${input.paymentMethod}`,
            at: now,
          },
        ]
      : []),
  ];

  for (let attempt = 0; attempt < MAX_REFERENCE_ATTEMPTS; attempt++) {
    try {
      const booking = await Booking.create({
        bookingReference: generateBookingReference(),
        flightNo: flight.flightNo,
        flightId: flight._id,
        ...(ctx.userId ? { userId: ctx.userId } : {}),
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passengers: input.passengers,
        additionalPassengers: input.additionalPassengers,
        classType: flight.classType,
        seatPreference: input.seatPreference,
        fareTier,
        selectedSeats,
        fareBreakdown,
        boardingGroup: boardingGroupFor(cabin, fareTier),
        specialRequest: input.specialRequest,
        route: `${flight.originCode} → ${flight.destinationCode}`,
        departureDate: flight.departureDate,
        departureTime: flight.departureTime,
        totalAmount: fareBreakdown.total,
        status: "Confirmed",
        paymentMethod: input.paymentMethod,
        paymentStatus,
        paidAt: paymentStatus === "Paid" ? now : undefined,
        auditLog,
        idempotencyKey: input.idempotencyKey,
      });
      return { booking, created: true };
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        const msg = String((error as { message?: string }).message);
        if (msg.includes("idempotencyKey")) {
          // Lost a race with an identical request: return its booking only if it matches.
          await release();
          const existing = await Booking.findOne({
            idempotencyKey: input.idempotencyKey,
          });
          if (existing) {
            if (!matchesIdempotentBooking(existing, input)) throw idempotencyConflict();
            return { booking: existing, created: false };
          }
        }
        continue; // reference collision: retry with a new reference
      }
      await release();
      throw error;
    }
  }

  await release();
  throw new ApiError(
    500,
    "REFERENCE_FAILED",
    "Could not allocate a booking reference."
  );
}

/** Guest lookup: both reference and email must match. */
export async function lookupBooking(reference: string, email: string) {
  await connectDB();
  const booking = await Booking.findOne({
    bookingReference: reference,
    email,
  });
  if (!booking) {
    throw new ApiError(
      404,
      "BOOKING_NOT_FOUND",
      "No booking matches those details."
    );
  }
  return booking;
}

/** Applies a status change if the state machine allows it; releases seats on cancel. */
export async function changeBookingStatus(
  reference: string,
  to: BookingStatus,
  filter: { email?: string } = {}
) {
  await connectDB();
  const current = await Booking.findOne({
    bookingReference: reference,
    ...filter,
  });
  if (!current) {
    throw new ApiError(404, "BOOKING_NOT_FOUND", "Booking not found.");
  }

  const from = current.status as BookingStatus;
  if (!canTransition(from, to)) {
    throw new ApiError(
      409,
      "INVALID_TRANSITION",
      `Cannot change a ${from} booking to ${to}.`
    );
  }

  const actor = filter.email ? "passenger" : "admin";
  // Compare-and-set on the previous status so a concurrent change loses cleanly.
  const updated = await Booking.findOneAndUpdate(
    { _id: current._id, status: from },
    {
      $set: { status: to },
      $push: {
        auditLog: {
          event: to === "Cancelled" ? "BOOKING_CANCELLED" : "STATUS_UPDATED",
          actor,
          detail:
            to === "Cancelled"
              ? `Cancelled by ${actor}; ${current.passengers} seat${current.passengers === 1 ? "" : "s"} released`
              : `Status changed from ${from} to ${to}`,
          at: new Date(),
        },
      },
    },
    { new: true }
  );
  if (!updated) {
    throw new ApiError(
      409,
      "CONFLICT",
      "Booking was modified by another request. Reload and retry."
    );
  }

  if (to === "Cancelled" && SEAT_HOLDING.includes(from) && (current.flightId || current.flightNo)) {
    const flightFilter = current.flightId
      ? { _id: current.flightId }
      : { flightNo: current.flightNo };
    const seats: string[] = Array.isArray(current.selectedSeats) ? current.selectedSeats : [];
    const releaseUpdate: Record<string, unknown> = {
      $inc: { availableSeats: current.passengers },
    };
    if (seats.length > 0) {
      releaseUpdate.$pull = { occupiedSeats: { $in: seats } };
    }
    await Flight.updateOne(flightFilter, releaseUpdate);
  }
  return updated;
}

/**
 * Staff confirm that an in-person payment was received. This is the only way a
 * "Pay later" booking becomes "Paid", which unlocks its boarding pass & check-in.
 * Compare-and-set, so it can't be applied twice or to a cancelled booking.
 */
export async function markBookingPaid(reference: string) {
  await connectDB();
  const now = new Date();
  const updated = await Booking.findOneAndUpdate(
    { bookingReference: reference, status: { $ne: "Cancelled" }, paymentStatus: { $ne: "Paid" } },
    {
      $set: { paymentStatus: "Paid", paidAt: now },
      $push: {
        auditLog: {
          event: "PAYMENT_CONFIRMED",
          actor: "admin",
          detail: "In-person payment recorded by staff",
          at: now,
        },
      },
    },
    { new: true }
  );
  if (updated) return updated;

  const current = await Booking.findOne({ bookingReference: reference });
  if (!current) throw new ApiError(404, "BOOKING_NOT_FOUND", "Booking not found.");
  if (current.status === "Cancelled") {
    throw new ApiError(409, "BOOKING_CANCELLED", "A cancelled booking can't be marked as paid.");
  }
  throw new ApiError(409, "ALREADY_PAID", "This booking is already marked as paid.");
}

/**
 * Online passenger check-in: requires BOTH reference and email, plus Confirmed & Paid status.
 * Auto-assigns real cabin seats if none were pre-selected, allocates gate / boarding group /
 * sequence number, and records an immutable audit event. Idempotent if already checked in.
 */
export async function checkInBooking(reference: string, email: string) {
  await connectDB();
  const current = await Booking.findOne({ bookingReference: reference, email });
  if (!current) {
    throw new ApiError(404, "BOOKING_NOT_FOUND", "No booking matches those details.");
  }
  if (current.status !== "Confirmed") {
    throw new ApiError(
      409,
      "CHECKIN_UNAVAILABLE",
      "Only confirmed reservations can check in."
    );
  }
  if (current.paymentStatus !== "Paid") {
    throw new ApiError(
      409,
      "PAYMENT_REQUIRED",
      "Complete payment before checking in online."
    );
  }
  if (current.checkedInAt) {
    return { booking: current, alreadyCheckedIn: true };
  }

  const cabin = (current.classType as CabinClass) || "Economy";
  const fareTier: FareTier =
    current.fareTier === "Standard" || current.fareTier === "Flex" ? current.fareTier : "Lite";
  let seats: string[] = Array.isArray(current.selectedSeats) ? [...current.selectedSeats] : [];

  // Auto-assign physical seats if the guest skipped seat selection during booking.
  if (seats.length < current.passengers) {
    const flightDoc = await Flight.findOne(
      current.flightId ? { _id: current.flightId } : { flightNo: current.flightNo }
    );
    const occupied = ((flightDoc?.occupiedSeats as string[] | undefined) ?? []);
    const assigned = autoAssignSeats(cabin, occupied, current.passengers, current.seatPreference);
    if (assigned.length > 0 && flightDoc) {
      const locked = await Flight.findOneAndUpdate(
        { _id: flightDoc._id, occupiedSeats: { $nin: assigned } },
        { $addToSet: { occupiedSeats: { $each: assigned } } },
        { new: true }
      );
      if (locked) seats = assigned;
    }
  }

  const originCode = String(current.route ?? "").split(/→|->/)[0]?.trim() || "MNL";
  const boardingGate = assignGate(current.flightNo, originCode);
  const boardingGroup = current.boardingGroup || boardingGroupFor(cabin, fareTier);
  const boardingTime = computeBoardingTime(current.departureTime);
  const boardingSequence = `SEQ ${String(randomInt(1, 180)).padStart(3, "0")}`;
  const now = new Date();

  const updated = await Booking.findOneAndUpdate(
    { _id: current._id, status: "Confirmed", checkedInAt: { $exists: false } },
    {
      $set: {
        checkedInAt: now,
        selectedSeats: seats,
        boardingGate,
        boardingGroup,
        boardingTime,
        boardingSequence,
      },
      $push: {
        auditLog: {
          event: "CHECKED_IN",
          actor: "passenger",
          detail: `Online check-in complete · ${boardingGate} · ${boardingGroup}${seats.length ? ` · Seats ${seats.join(", ")}` : ""}`,
          at: now,
        },
      },
    },
    { new: true }
  );

  if (!updated) {
    const latest = await Booking.findOne({ _id: current._id });
    if (latest?.checkedInAt) return { booking: latest, alreadyCheckedIn: true };
    throw new ApiError(409, "CONFLICT", "Booking changed during check-in. Please reload and retry.");
  }
  return { booking: updated, alreadyCheckedIn: false };
}
