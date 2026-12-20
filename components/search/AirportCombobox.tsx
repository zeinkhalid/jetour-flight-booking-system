"use client";

import * as React from "react";
import { Popover } from "radix-ui";
import { Check, ChevronDown, Search } from "lucide-react";

import {
  findGlobalAirport,
  searchGlobalAirports,
  type GlobalAirport,
} from "@/lib/airports/catalog";
import type { Airport } from "@/lib/flights/service";
import { cn } from "@/lib/utils";

type Props = {
  id?: string;
  value: string;
  onChange: (code: string) => void;
  /** Additional live airports from MongoDB (merged with the global IATA catalog). */
  extraAirports?: readonly Airport[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/**
 * Searchable global airport picker (IATA code, city, country, airport name, or region).
 * Never locked to a fixed list of 6 cities.
 */
export function AirportCombobox({
  id,
  value,
  onChange,
  extraAirports = [],
  placeholder = "Search city, country, or IATA",
  disabled,
  className,
  ...aria
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listId = React.useId();

  const results: GlobalAirport[] = React.useMemo(
    () => searchGlobalAirports(query, extraAirports, 40),
    [query, extraAirports]
  );

  const selected = React.useMemo(() => {
    if (!value) return undefined;
    const fromGlobal = findGlobalAirport(value);
    if (fromGlobal) return fromGlobal;
    const fromExtra = extraAirports.find(
      (a) => a.code.toUpperCase() === value.toUpperCase()
    );
    return fromExtra
      ? {
          code: fromExtra.code.toUpperCase(),
          city: fromExtra.city,
          country: "",
          name: "",
          region: "Asia" as const,
          lat: 0,
          lon: 0,
        }
      : undefined;
  }, [value, extraAirports]);

  function pick(code: string) {
    onChange(code);
    setQuery("");
    setOpen(false);
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-haspopup="listbox"
          disabled={disabled}
          aria-invalid={aria["aria-invalid"]}
          aria-describedby={aria["aria-describedby"]}
          className={cn(
            "flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3.5 text-left text-base shadow-xs outline-none transition-colors hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
            className
          )}
        >
          <span className={cn("truncate", !selected && "text-muted-foreground")}>
            {selected ? (
              <>
                <span className="font-mono font-semibold text-brand-ink">{selected.code}</span>{" "}
                <span>{selected.city}</span>
              </>
            ) : (
              placeholder
            )}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className="z-[100] w-[max(var(--radix-popover-trigger-width),19rem)] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-pop outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
            <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results.length > 0) {
                  e.preventDefault();
                  pick(results[0].code);
                }
              }}
              placeholder="Type city, country, or IATA (e.g. Paris, JFK, Japan)…"
              aria-label="Search airports"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          <div
            id={listId}
            role="listbox"
            className="max-h-72 overflow-y-auto overscroll-contain p-1.5"
          >
            {results.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                No matching airport found. Try a major city, country, or 3-letter IATA code.
              </p>
            ) : (
              results.map((a) => {
                const isSelected = a.code === value.toUpperCase();
                return (
                  <button
                    key={a.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => pick(a.code)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted",
                      isSelected && "bg-muted font-medium"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate">
                        <span className="font-mono text-xs font-semibold text-brand-ink">
                          {a.code}
                        </span>{" "}
                        <span className="font-medium text-foreground">{a.city}</span>
                        <span className="text-muted-foreground"> · {a.country}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{a.name}</p>
                    </div>
                    {isSelected ? (
                      <Check aria-hidden className="size-4 shrink-0 text-brand-ink" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
