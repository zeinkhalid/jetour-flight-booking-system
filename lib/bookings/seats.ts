import type { CLASS_TYPES } from "@/lib/validation/flight";

export type CabinClass = (typeof CLASS_TYPES)[number];

export type SeatTier = "standard" | "extra-legroom" | "cabin-included";

export type CabinSeat = {
  /** e.g. "12A" */
  code: string;
  row: number;
  column: string;
  position: "window" | "middle" | "aisle";
  tier: SeatTier;
  isExitRow: boolean;
  /** Per-seat fee in PHP when not covered by the passenger's fare tier. */
  fee: number;
};

export type CabinLayout = {
  aircraft: string;
  cabin: CabinClass;
  /** Columns on each side of the aisle, e.g. [["A","B","C"],["D","E","F"]] */
  groups: readonly (readonly string[])[];
  rows: number[];
  exitRows: number[];
  extraLegroomRows: number[];
  seats: CabinSeat[];
};

export const EXTRA_LEGROOM_FEE = 450;
export const STANDARD_SEAT_FEE = 180;

const CONFIG: Record<
  CabinClass,
  {
    aircraft: string;
    groups: readonly (readonly string[])[];
    rowStart: number;
    rowCount: number;
    exitRows: number[];
    extraLegroomRows: number[];
    included: boolean;
  }
> = {
  Business: {
    aircraft: "Airbus A350-900",
    groups: [
      ["A", "C"],
      ["D", "F"],
    ],
    rowStart: 1,
    rowCount: 5,
    exitRows: [],
    extraLegroomRows: [1],
    included: true,
  },
  "Premium Economy": {
    aircraft: "Airbus A330-900neo",
    groups: [
      ["A", "B"],
      ["D", "E", "F"],
      ["H", "K"],
    ],
    rowStart: 6,
    rowCount: 6,
    exitRows: [6],
    extraLegroomRows: [6],
    included: true,
  },
  Economy: {
    aircraft: "Airbus A321neo",
    groups: [
      ["A", "B", "C"],
      ["D", "E", "F"],
    ],
    rowStart: 10,
    rowCount: 16,
    exitRows: [10, 18],
    extraLegroomRows: [10, 11, 18],
    included: false,
  },
};

function seatPosition(
  groupIdx: number,
  groupCount: number,
  colIdx: number,
  groupLen: number
): CabinSeat["position"] {
  if (groupIdx === 0 && colIdx === 0) return "window";
  if (groupIdx === groupCount - 1 && colIdx === groupLen - 1) return "window";
  if (colIdx === 0 || colIdx === groupLen - 1) return "aisle";
  return "middle";
}

/** Deterministic aircraft cabin seat map derived from cabin class. */
export function buildCabinLayout(cabin: CabinClass = "Economy"): CabinLayout {
  const cfg = CONFIG[cabin] ?? CONFIG.Economy;
  const rows = Array.from({ length: cfg.rowCount }, (_, i) => cfg.rowStart + i);
  const seats: CabinSeat[] = [];

  for (const row of rows) {
    const isExitRow = cfg.exitRows.includes(row);
    const isExtra = cfg.extraLegroomRows.includes(row);
    cfg.groups.forEach((group, gIdx) => {
      group.forEach((column, cIdx) => {
        const tier: SeatTier = cfg.included
          ? "cabin-included"
          : isExtra
            ? "extra-legroom"
            : "standard";
        const fee = cfg.included
          ? 0
          : isExtra
            ? EXTRA_LEGROOM_FEE
            : STANDARD_SEAT_FEE;
        seats.push({
          code: `${row}${column}`,
          row,
          column,
          position: seatPosition(gIdx, cfg.groups.length, cIdx, group.length),
          tier,
          isExitRow,
          fee,
        });
      });
    });
  }

  return {
    aircraft: cfg.aircraft,
    cabin,
    groups: cfg.groups,
    rows,
    exitRows: cfg.exitRows,
    extraLegroomRows: cfg.extraLegroomRows,
    seats,
  };
}

export function seatLookupMap(cabin: CabinClass = "Economy"): Map<string, CabinSeat> {
  return new Map(buildCabinLayout(cabin).seats.map((s) => [s.code, s]));
}

export function isValidSeatForCabin(code: string, cabin: CabinClass): boolean {
  return seatLookupMap(cabin).has(code.toUpperCase());
}

/** Picks contiguous available seats matching a preference when auto-assigning at check-in. */
export function autoAssignSeats(
  cabin: CabinClass,
  occupied: readonly string[],
  count: number,
  preference = "Any available seat"
): string[] {
  const taken = new Set(occupied.map((s) => s.toUpperCase()));
  const layout = buildCabinLayout(cabin);
  const free = layout.seats.filter((s) => !taken.has(s.code));
  if (free.length < count) return free.map((s) => s.code);

  const wantedPos =
    preference === "Window seat"
      ? "window"
      : preference === "Aisle seat"
        ? "aisle"
        : preference === "Middle seat"
          ? "middle"
          : null;

  // Prefer non-exit standard seats first, then match seat position preference.
  const ranked = [...free].sort((a, b) => {
    const aPref = wantedPos && a.position === wantedPos ? 0 : 1;
    const bPref = wantedPos && b.position === wantedPos ? 0 : 1;
    if (aPref !== bPref) return aPref - bPref;
    const aTier = a.tier === "extra-legroom" ? 1 : 0;
    const bTier = b.tier === "extra-legroom" ? 1 : 0;
    if (aTier !== bTier) return aTier - bTier;
    return a.row - b.row || a.column.localeCompare(b.column);
  });

  // For multi-passenger parties, try to seat them together in the same row if possible.
  if (count > 1) {
    for (const row of layout.rows) {
      const rowFree = free.filter((s) => s.row === row && !s.isExitRow);
      if (rowFree.length >= count) {
        return rowFree.slice(0, count).map((s) => s.code);
      }
    }
  }
  return ranked.slice(0, count).map((s) => s.code);
}

/** Computes a realistic boarding time 45 minutes prior to departure. */
export function computeBoardingTime(departureTime: string): string {
  const m = departureTime.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return departureTime;
  const total = (Number(m[1]) * 60 + Number(m[2]) - 45 + 1440) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Deterministic terminal & gate derived from flight number and origin code. */
export function assignGate(flightNo: string, originCode: string): string {
  let hash = 0;
  for (const ch of `${originCode}:${flightNo}`) {
    hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  }
  const concourse = ["A", "B", "C"][hash % 3];
  const gateNum = (hash % 18) + 1;
  return `T3 · ${concourse}${gateNum}`;
}
