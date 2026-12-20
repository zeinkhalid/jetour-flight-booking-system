import { connectDB } from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Flight from "@/models/Flight";
import User from "@/models/User";
import type { Flight as FlightType } from "@/types/flight";

export type AdminUser = {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  role: "passenger" | "admin";
  bookingCount: number;
  lastLoginAt: string | null;
  createdAt: string;
};

export type AdminBooking = {
  _id: string;
  bookingReference: string;
  fullName: string;
  email: string;
  phone: string;
  flightNo: string;
  route: string;
  departureDate: string;
  departureTime: string;
  passengers: number;
  additionalPassengers?: string[];
  fareTier?: "Lite" | "Standard" | "Flex";
  selectedSeats?: string[];
  checkedInAt?: string;
  boardingGate?: string;
  totalAmount: number;
  paymentMethod?: string;
  paymentStatus?: "Paid" | "Pay later";
  status: "Pending" | "Confirmed" | "Cancelled";
  createdAt: string;
};

const plain = <T,>(v: unknown): T => JSON.parse(JSON.stringify(v));

export async function getAdminFlights(): Promise<FlightType[]> {
  await connectDB();
  return plain(await Flight.find().sort({ departureDate: 1, departureTime: 1 }).lean());
}

export async function getAdminBookings(status?: string): Promise<AdminBooking[]> {
  await connectDB();
  const filter = status && ["Pending", "Confirmed", "Cancelled"].includes(status) ? { status } : {};
  return plain(await Booking.find(filter).select("-idempotencyKey -__v").sort({ createdAt: -1 }).limit(500).lean());
}

export async function getAdminUsers(role?: string): Promise<AdminUser[]> {
  await connectDB();
  const filter = role === "admin" || role === "passenger" ? { role } : {};
  const [users, bookingCounts] = await Promise.all([
    User.find(filter)
      .select("-passwordHash -__v")
      .sort({ role: 1, createdAt: -1 })
      .limit(500)
      .lean<
        {
          _id: unknown;
          fullName: string;
          email: string;
          phone?: string;
          role: "passenger" | "admin";
          lastLoginAt?: Date;
          createdAt?: Date;
        }[]
      >(),
    Booking.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$email", count: { $sum: 1 } } },
    ]),
  ]);

  const counts = new Map(bookingCounts.map((b) => [b._id, b.count]));
  return users.map((u) => ({
    _id: String(u._id),
    fullName: u.fullName,
    email: u.email,
    phone: u.phone ?? "",
    role: u.role === "admin" ? "admin" : "passenger",
    bookingCount: counts.get(u.email) ?? 0,
    lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : "",
  }));
}

export async function getAdminStats() {
  await connectDB();
  const [flightAgg, bookingAgg, checkedInCount, recent, lowSeats] = await Promise.all([
    Flight.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          seats: { $sum: "$availableSeats" },
        },
      },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
    ]),
    Booking.countDocuments({ status: "Confirmed", checkedInAt: { $exists: true, $ne: null } }),
    Booking.find().select("-idempotencyKey -__v").sort({ createdAt: -1 }).limit(6).lean(),
    Flight.find({ status: "Scheduled", availableSeats: { $lte: 5 } })
      .sort({ availableSeats: 1 })
      .limit(5)
      .lean(),
  ]);

  const f = (s: string) => flightAgg.find((r) => r._id === s);
  const b = (s: string) => bookingAgg.find((r) => r._id === s);

  return {
    flights: {
      total: flightAgg.reduce((n, r) => n + r.count, 0),
      scheduled: f("Scheduled")?.count ?? 0,
      openSeats: f("Scheduled")?.seats ?? 0,
    },
    bookings: {
      total: bookingAgg.reduce((n, r) => n + r.count, 0),
      confirmed: b("Confirmed")?.count ?? 0,
      pending: b("Pending")?.count ?? 0,
      cancelled: b("Cancelled")?.count ?? 0,
      checkedIn: checkedInCount,
    },
    bookedValue: (b("Confirmed")?.revenue ?? 0) + (b("Pending")?.revenue ?? 0),
    recent: plain<AdminBooking[]>(recent),
    lowSeats: plain<FlightType[]>(lowSeats),
  };
}
