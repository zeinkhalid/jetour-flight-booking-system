import {
  estimateFlightMinutes,
  findGlobalAirport,
  formatDuration,
  haversineKm,
  type GlobalAirport,
} from "@/lib/airports/catalog";
import { connectDB } from "@/lib/mongodb";
import Flight from "@/models/Flight";

function hashRoute(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function addMinutesToTime(hhmm: string, mins: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (h * 60 + m + mins) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function defaultDepartureDate(): string {
  const d = new Date(Date.now() + 3 * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function buildScheduleDocs(
  origin: GlobalAirport,
  destination: GlobalAirport,
  departureDate: string
) {
  const km = haversineKm(origin, destination);
  const { minutes, stops } = estimateFlightMinutes(km);
  const duration = formatDuration(minutes);
  const hash = hashRoute(`${origin.code}-${destination.code}-${departureDate}`);
  const baseFlightNum = 100 + (hash % 780); // 100..879

  // Distance-calibrated all-in Economy fare in PHP (short domestic ~₱3k, regional ~₱12k, long-haul ~₱38k–₱58k).
  const rawEco = 2200 + km * 3.85;
  const ecoPrice = Math.round(rawEco / 100) * 100;
  const premPrice = Math.round((ecoPrice * 1.58) / 100) * 100;
  const bizPrice = Math.round((ecoPrice * 2.85) / 100) * 100;

  const slots = [
    {
      offset: 0,
      departureTime: "08:15",
      classType: "Economy" as const,
      baggage: "20kg",
      price: ecoPrice,
      availableSeats: 48,
      tag: stops === 0 ? "Direct" : "Best value",
    },
    {
      offset: 1,
      departureTime: "14:40",
      classType: "Premium Economy" as const,
      baggage: "30kg",
      price: premPrice,
      availableSeats: 24,
      tag: "Popular",
    },
    {
      offset: 2,
      departureTime: "21:10",
      classType: "Business" as const,
      baggage: "40kg",
      price: bizPrice,
      availableSeats: 14,
      tag: "Flagship",
    },
  ];

  // Compact date suffix (MMDD) keeps flightNo unique per route+date while staying <= 12 chars.
  const dateTag = departureDate.replace(/-/g, "").slice(4, 8);

  return slots.map((slot) => ({
    flightNo: `JT-${baseFlightNum + slot.offset}${dateTag ? `-${dateTag}` : ""}`.slice(0, 12),
    airline: "Jetour Airways",
    origin: origin.city,
    destination: destination.city,
    originCode: origin.code,
    destinationCode: destination.code,
    departureDate,
    departureTime: slot.departureTime,
    arrivalTime: addMinutesToTime(slot.departureTime, minutes),
    duration,
    classType: slot.classType,
    baggage: slot.baggage,
    price: slot.price,
    availableSeats: slot.availableSeats,
    occupiedSeats: [] as string[],
    status: "Scheduled" as const,
    tag: slot.tag,
    stops,
    isDemo: false,
  }));
}

/**
 * Ensures any valid global airport pair searched by a user has real persisted
 * scheduled flights in MongoDB (idempotent upsert via $setOnInsert so admin edits
 * and seat inventory are never overwritten).
 */
export async function ensureGlobalRouteFlights(
  fromTerm?: string,
  toTerm?: string,
  date?: string
): Promise<boolean> {
  if (!fromTerm || !toTerm) return false;
  const origin = findGlobalAirport(fromTerm);
  const destination = findGlobalAirport(toTerm);
  if (!origin || !destination || origin.code === destination.code) return false;

  const targetDate = date || defaultDepartureDate();
  await connectDB();

  const existing = await Flight.countDocuments({
    originCode: origin.code,
    destinationCode: destination.code,
    ...(date ? { departureDate: date } : {}),
    status: "Scheduled",
  });
  if (existing > 0) return false;

  const docs = buildScheduleDocs(origin, destination, targetDate);
  // Idempotent upsert: concurrent searches for the same route/date never duplicate flights.
  await Promise.all(
    docs.map((doc) =>
      Flight.updateOne(
        { flightNo: doc.flightNo },
        { $setOnInsert: doc },
        { upsert: true }
      ).catch(() => undefined)
    )
  );
  return true;
}
