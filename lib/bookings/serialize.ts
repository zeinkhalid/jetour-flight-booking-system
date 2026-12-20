import type { FareBreakdown, FareTier } from "./pricing";

export type AuditEntry = {
  event: string;
  actor: "passenger" | "admin" | "system";
  detail: string;
  at: string;
};

/** The booking fields a guest may see. Never includes internal ids or the idempotency key. */
export type PublicBooking = {
  bookingReference: string;
  status: "Pending" | "Confirmed" | "Cancelled";
  flightNo: string;
  route: string;
  departureDate: string;
  departureTime: string;
  classType: string;
  fullName: string;
  email: string;
  phone: string;
  passengers: number;
  additionalPassengers: string[];
  seatPreference: string;
  fareTier: FareTier;
  selectedSeats: string[];
  fareBreakdown: FareBreakdown | null;
  checkedInAt: string | null;
  boardingGroup: string | null;
  boardingGate: string | null;
  boardingTime: string | null;
  boardingSequence: string | null;
  auditLog: AuditEntry[];
  specialRequest: string;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: "Paid" | "Pay later";
  createdAt: string;
};

type Source = {
  [K in keyof Omit<PublicBooking, "createdAt">]?: unknown;
} & { createdAt?: unknown };

function parseBreakdown(raw: unknown): FareBreakdown | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.total !== "number") return null;
  return {
    baseFare: Number(r.baseFare ?? 0),
    taxesAndFees: Number(r.taxesAndFees ?? 0),
    bundleFee: Number(r.bundleFee ?? 0),
    seatFee: Number(r.seatFee ?? 0),
    total: Number(r.total),
  };
}

function parseAudit(raw: unknown): AuditEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === "object"))
    .map((e) => ({
      event: String(e.event ?? ""),
      actor: (e.actor === "passenger" || e.actor === "admin" ? e.actor : "system") as AuditEntry["actor"],
      detail: String(e.detail ?? ""),
      at: e.at ? new Date(e.at as string | Date).toISOString() : "",
    }));
}

export function toPublicBooking(doc: Source): PublicBooking {
  const d = (typeof (doc as { toObject?: () => Source }).toObject === "function"
    ? (doc as { toObject: () => Source }).toObject()
    : doc) as Source;
  const tier = d.fareTier === "Standard" || d.fareTier === "Flex" ? d.fareTier : "Lite";
  return {
    bookingReference: String(d.bookingReference),
    status: d.status as PublicBooking["status"],
    flightNo: String(d.flightNo),
    route: String(d.route),
    departureDate: String(d.departureDate),
    departureTime: String(d.departureTime),
    classType: String(d.classType),
    fullName: String(d.fullName),
    email: String(d.email),
    phone: String(d.phone),
    passengers: Number(d.passengers),
    additionalPassengers: Array.isArray(d.additionalPassengers)
      ? (d.additionalPassengers as unknown[]).map(String)
      : [],
    seatPreference: String(d.seatPreference),
    fareTier: tier,
    selectedSeats: Array.isArray(d.selectedSeats)
      ? (d.selectedSeats as unknown[]).map((s) => String(s).toUpperCase())
      : [],
    fareBreakdown: parseBreakdown(d.fareBreakdown),
    checkedInAt: d.checkedInAt ? new Date(d.checkedInAt as string | Date).toISOString() : null,
    boardingGroup: d.boardingGroup ? String(d.boardingGroup) : null,
    boardingGate: d.boardingGate ? String(d.boardingGate) : null,
    boardingTime: d.boardingTime ? String(d.boardingTime) : null,
    boardingSequence: d.boardingSequence ? String(d.boardingSequence) : null,
    auditLog: parseAudit(d.auditLog),
    specialRequest: String(d.specialRequest ?? ""),
    totalAmount: Number(d.totalAmount),
    paymentMethod: String(d.paymentMethod ?? "Airport counter"),
    paymentStatus: d.paymentStatus === "Paid" ? "Paid" : "Pay later",
    createdAt: d.createdAt ? new Date(d.createdAt as string | Date).toISOString() : "",
  };
}
