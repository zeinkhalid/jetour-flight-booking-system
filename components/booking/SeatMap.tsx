"use client";

import { useMemo } from "react";
import { RotateCcw, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FARE_TIER_SPECS, type FareTier } from "@/lib/bookings/pricing";
import {
  autoAssignSeats,
  buildCabinLayout,
  type CabinClass,
  type CabinSeat,
} from "@/lib/bookings/seats";
import { formatPeso } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  cabin: CabinClass;
  passengers: number;
  fareTier: FareTier;
  occupiedSeats: readonly string[];
  selectedSeats: string[];
  onChange: (seats: string[]) => void;
  seatPreference: string;
  error?: string;
};

/** Interactive aircraft cabin seat map with real-time occupancy and fare-tier pricing. */
export default function SeatMap({
  cabin,
  passengers,
  fareTier,
  occupiedSeats,
  selectedSeats,
  onChange,
  seatPreference,
  error,
}: Props) {
  const layout = useMemo(() => buildCabinLayout(cabin), [cabin]);
  const occupied = useMemo(
    () => new Set(occupiedSeats.map((s) => s.toUpperCase())),
    [occupiedSeats]
  );
  const selected = useMemo(() => new Set(selectedSeats), [selectedSeats]);
  const tierSpec = FARE_TIER_SPECS[fareTier];

  const seatByKey = useMemo(
    () => new Map(layout.seats.map((s) => [`${s.row}:${s.column}`, s])),
    [layout]
  );

  function effectiveFee(seat: CabinSeat): number {
    if (seat.fee === 0) return 0;
    if (seat.tier === "standard" && tierSpec.includesStandardSeat) return 0;
    if (seat.tier === "extra-legroom" && tierSpec.includesExtraLegroom) return 0;
    return seat.fee;
  }

  function toggle(code: string) {
    if (occupied.has(code)) return;
    if (selected.has(code)) {
      onChange(selectedSeats.filter((s) => s !== code));
      return;
    }
    if (selectedSeats.length >= passengers) {
      // Replace oldest selection so clicking a new seat feels instant for 1-pax bookings.
      onChange([...selectedSeats.slice(1), code]);
      return;
    }
    onChange([...selectedSeats, code]);
  }

  function autoPick() {
    const picked = autoAssignSeats(cabin, occupiedSeats, passengers, seatPreference);
    onChange(picked);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">
            {layout.aircraft} · {layout.cabin} cabin
          </p>
          <p className="text-xs text-muted-foreground">
            {selectedSeats.length > 0
              ? `Selected ${selectedSeats.length} of ${passengers}: ${selectedSeats.join(", ")}`
              : `Optional — pick ${passengers} seat${passengers === 1 ? "" : "s"} now, or skip for free assignment at check-in.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="xs" onClick={autoPick}>
            <Sparkles aria-hidden className="size-3.5" />
            Auto-assign
          </Button>
          {selectedSeats.length > 0 ? (
            <Button type="button" variant="ghost" size="xs" onClick={() => onChange([])}>
              <RotateCcw aria-hidden className="size-3.5" />
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3.5 rounded-[4px] border border-input bg-background" />
          Standard {tierSpec.includesStandardSeat || cabin !== "Economy" ? "(Included)" : `(+${formatPeso(180)})`}
        </span>
        {cabin === "Economy" ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3.5 rounded-[4px] border border-brand-ink bg-brand-soft" />
            Extra legroom {tierSpec.includesExtraLegroom ? "(Included)" : `(+${formatPeso(450)})`}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3.5 rounded-[4px] bg-brand" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3.5 rounded-[4px] bg-muted opacity-50" />
          Occupied
        </span>
      </div>

      {/* Aircraft fuselage cabin grid */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface p-4 sm:p-6">
        <div className="mx-auto w-fit min-w-[17rem]">
          {/* Cockpit nose indicator */}
          <div className="mb-4 flex items-center justify-center gap-2 border-b border-border pb-3 text-[0.6875rem] uppercase tracking-[0.22em] text-muted-foreground" style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}>
            <span>Front of cabin</span>
          </div>

          {/* Column letters */}
          <div className="mb-2 flex items-center justify-center gap-4 text-[0.6875rem] font-medium text-muted-foreground" style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}>
            {layout.groups.map((group, gIdx) => (
              <div key={gIdx} className="flex items-center gap-1.5">
                {group.map((col) => (
                  <span key={col} className="w-8 text-center sm:w-9">
                    {col}
                  </span>
                ))}
                {gIdx < layout.groups.length - 1 ? <span className="w-6 text-center opacity-50">·</span> : null}
              </div>
            ))}
          </div>

          {/* Seat rows */}
          <div className="max-h-72 space-y-1.5 overflow-y-auto px-1 py-1.5">
            {layout.rows.map((row) => {
              const isExit = layout.exitRows.includes(row);
              return (
                <div key={row}>
                  {isExit ? (
                    <div
                      className="my-1.5 flex items-center justify-between px-1 text-[0.625rem] uppercase tracking-[0.2em] text-brand-ink"
                      style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
                    >
                      <span>◀ Exit</span>
                      <span>Extra legroom</span>
                      <span>Exit ▶</span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-center gap-4">
                    {layout.groups.map((group, gIdx) => (
                      <div key={gIdx} className="flex items-center gap-1.5">
                        {group.map((col) => {
                          const seat = seatByKey.get(`${row}:${col}`);
                          if (!seat) return null;
                          const isTaken = occupied.has(seat.code);
                          const isPicked = selected.has(seat.code);
                          const fee = effectiveFee(seat);
                          const isExtra = seat.tier === "extra-legroom";

                          return (
                            <button
                              key={seat.code}
                              type="button"
                              disabled={isTaken}
                              aria-pressed={isPicked}
                              aria-label={`Seat ${seat.code}, ${seat.position}${isExtra ? ", extra legroom" : ""}${isTaken ? ", occupied" : fee > 0 ? `, ${formatPeso(fee)}` : ", included"}`}
                              title={
                                isTaken
                                  ? `${seat.code} · Occupied`
                                  : `${seat.code} · ${seat.position}${isExtra ? " · Extra legroom" : ""} · ${fee > 0 ? `+${formatPeso(fee)}` : "Included"}`
                              }
                              onClick={() => toggle(seat.code)}
                              className={cn(
                                "flex h-8 w-8 items-center justify-center rounded-md border text-[0.6875rem] font-medium tabular-nums transition-[transform,background-color,border-color,color] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:w-9",
                                isTaken &&
                                  "cursor-not-allowed border-transparent bg-muted text-muted-foreground/40 line-through",
                                !isTaken &&
                                  !isPicked &&
                                  !isExtra &&
                                  "border-input bg-background text-foreground hover:scale-105 hover:border-foreground/50 hover:bg-muted active:scale-95",
                                !isTaken &&
                                  !isPicked &&
                                  isExtra &&
                                  "border-brand-ink/70 bg-brand-soft text-foreground hover:scale-105 hover:border-brand-ink active:scale-95",
                                isPicked &&
                                  "scale-[1.03] border-brand bg-brand font-semibold text-brand-foreground shadow-xs active:scale-95"
                              )}
                            >
                              {isTaken ? "×" : seat.code}
                            </button>
                          );
                        })}
                        {gIdx < layout.groups.length - 1 ? (
                          <span
                            aria-hidden
                            className="w-6 text-center text-[0.6875rem] tabular-nums text-muted-foreground"
                            style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
                          >
                            {row}
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
