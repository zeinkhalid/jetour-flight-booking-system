import { seatLookupMap, type CabinClass } from "./seats";

export const FARE_TIERS = ["Lite", "Standard", "Flex"] as const;
export type FareTier = (typeof FARE_TIERS)[number];

export type FareTierSpec = {
  id: FareTier;
  name: string;
  tagline: string;
  /** Per-passenger surcharge in PHP on top of the flight's advertised all-in fare. */
  surcharge: number;
  extraBaggageKg: number;
  includesStandardSeat: boolean;
  includesExtraLegroom: boolean;
  boardingGroup: string;
  perks: readonly string[];
};

export const FARE_TIER_SPECS: Record<FareTier, FareTierSpec> = {
  Lite: {
    id: "Lite",
    name: "Lite",
    tagline: "Essential all-in fare",
    surcharge: 0,
    extraBaggageKg: 0,
    includesStandardSeat: false,
    includesExtraLegroom: false,
    boardingGroup: "Group 3",
    perks: [
      "7 kg cabin bag + included base baggage",
      "Free random seat at online check-in",
      "Self-service cancellation",
    ],
  },
  Standard: {
    id: "Standard",
    name: "Standard",
    tagline: "Extra baggage & seat selection",
    surcharge: 850,
    extraBaggageKg: 10,
    includesStandardSeat: true,
    includesExtraLegroom: false,
    boardingGroup: "Group 2",
    perks: [
      "+10 kg additional checked baggage",
      "Complimentary standard seat selection",
      "Priority check-in lane · Group 2 boarding",
    ],
  },
  Flex: {
    id: "Flex",
    name: "Flex",
    tagline: "Maximum flexibility & comfort",
    surcharge: 1950,
    extraBaggageKg: 20,
    includesStandardSeat: true,
    includesExtraLegroom: true,
    boardingGroup: "Group 1",
    perks: [
      "+20 kg additional checked baggage",
      "Complimentary extra-legroom & exit-row seats",
      "Group 1 priority boarding & flexible cancellation",
    ],
  },
};

export type FareBreakdown = {
  /** Base airfare portion (all-in fare minus regulatory taxes/fees). */
  baseFare: number;
  /** Passenger service charge & aviation fees (included in advertised fare). */
  taxesAndFees: number;
  /** Optional fare bundle upgrade (Standard / Flex). */
  bundleFee: number;
  /** Seat selection charges (0 if unselected or covered by bundle/cabin). */
  seatFee: number;
  /** Final authoritative total in PHP. */
  total: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Computes the base all-inclusive fare total (PHP).
 * Advertised flight fares are all-in (taxes & terminal fees included).
 */
export function computeTotal(unitPrice: number, passengers: number): number {
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new RangeError("Invalid unit price");
  }
  if (!Number.isInteger(passengers) || passengers < 1) {
    throw new RangeError("Invalid passenger count");
  }
  return round2(unitPrice * passengers);
}

/**
 * Authoritative server-side itemized fare calculation.
 * Decomposes the advertised all-in fare into base fare + airport/aviation fees,
 * then adds optional fare bundle and seat-selection charges.
 */
export function computeFareBreakdown(opts: {
  unitPrice: number;
  passengers: number;
  fareTier?: FareTier;
  cabin?: CabinClass;
  selectedSeats?: readonly string[];
}): FareBreakdown {
  const allIn = computeTotal(opts.unitPrice, opts.passengers);
  const tier = FARE_TIER_SPECS[opts.fareTier ?? "Lite"] ?? FARE_TIER_SPECS.Lite;

  // Transparent regulatory fee decomposition (never inflates advertised Lite fare).
  const feePerPax = Math.min(550, round2(opts.unitPrice * 0.12));
  const taxesAndFees = round2(feePerPax * opts.passengers);
  const baseFare = round2(allIn - taxesAndFees);
  const bundleFee = round2(tier.surcharge * opts.passengers);

  let seatFee = 0;
  if (opts.selectedSeats?.length) {
    const map = seatLookupMap(opts.cabin ?? "Economy");
    for (const code of opts.selectedSeats) {
      const seat = map.get(code.toUpperCase());
      if (!seat || seat.fee === 0) continue;
      if (seat.tier === "standard" && tier.includesStandardSeat) continue;
      if (seat.tier === "extra-legroom" && tier.includesExtraLegroom) continue;
      seatFee += seat.fee;
    }
    seatFee = round2(seatFee);
  }

  return {
    baseFare,
    taxesAndFees,
    bundleFee,
    seatFee,
    total: round2(allIn + bundleFee + seatFee),
  };
}

export function boardingGroupFor(cabin: CabinClass, fareTier: FareTier = "Lite"): string {
  if (cabin === "Business" || fareTier === "Flex") return "Group 1";
  if (cabin === "Premium Economy" || fareTier === "Standard") return "Group 2";
  return "Group 3";
}

