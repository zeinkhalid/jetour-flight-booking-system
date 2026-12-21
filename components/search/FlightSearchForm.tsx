"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Globe, Search } from "lucide-react";

import { AirportCombobox } from "@/components/search/AirportCombobox";
import RouteAtlasMap from "@/components/search/RouteAtlasMap";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { SelectMenu } from "@/components/ui/select-menu";
import { CABINS } from "@/lib/flights/search";
import {
  buildSearchHref,
  validateSearchForm,
  type SearchFormErrors,
  type SearchFormValues,
} from "@/lib/flights/searchForm";
import type { Airport } from "@/lib/flights/service";
import { cn } from "@/lib/utils";

const EMPTY: SearchFormValues = {
  trip: "round",
  from: "",
  to: "",
  date: "",
  returnDate: "",
  passengers: 1,
  cabin: "",
};

function localToday(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

const SWAP_BUTTON =
  "group/swap inline-flex shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs outline-none transition-colors duration-200 hover:border-foreground/30 hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 active:scale-95";

type Props = {
  airports: Airport[];
  initial?: Partial<SearchFormValues>;
  /** "compact" is the slim bar on the results page. */
  variant?: "hero" | "compact";
  className?: string;
};

export default function FlightSearchForm({
  airports,
  initial,
  variant = "hero",
  className,
}: Props) {
  const router = useRouter();
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const compact = variant === "compact";
  const [values, setValues] = useState<SearchFormValues>({ ...EMPTY, ...initial });
  const [errors, setErrors] = useState<SearchFormErrors>({});
  const [showMap, setShowMap] = useState(!compact);
  const formRef = useRef<HTMLFormElement>(null);
  const [swapTurns, setSwapTurns] = useState(0);

  const set = <K extends keyof SearchFormValues>(k: K, v: SearchFormValues[K]) => {
    setValues((prev) => ({ ...prev, [k]: v }));
    if (errors[k as keyof SearchFormErrors]) {
      setErrors((prev) => ({ ...prev, [k]: undefined }));
    }
  };

  function swap() {
    setValues((prev) => ({ ...prev, from: prev.to, to: prev.from }));
    setSwapTurns((n) => n + 1);
  }

  const swapIcon = (
    <span className="flex transition-transform duration-300 ease-out group-hover/swap:rotate-180 group-focus-visible/swap:rotate-180 motion-reduce:transition-none">
      <ArrowLeftRight
        className="size-4 transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ rotate: `${swapTurns * 180}deg` }}
        aria-hidden
      />
    </span>
  );

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateSearchForm(values, localToday());
    setErrors(found);
    const first = (["from", "to", "date", "returnDate"] as const).find(
      (k) => found[k]
    );
    if (first) {
      const target = first === "returnDate" ? "return" : first;
      formRef.current
        ?.querySelector<HTMLElement>(`[id$="-${target}"]`)
        ?.focus();
      return;
    }
    router.push(buildSearchHref(values));
  }

  const fieldError = (k: keyof SearchFormErrors, name: string) =>
    errors[k] ? (
      <p id={id(`${name}-error`)} role="alert" className="mt-1.5 text-sm text-danger-ink">
        {errors[k]}
      </p>
    ) : null;
  const a11y = (k: keyof SearchFormErrors, name: string) => ({
    "aria-invalid": errors[k] ? (true as const) : undefined,
    "aria-describedby": errors[k] ? id(`${name}-error`) : undefined,
  });

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      aria-label="Search flights"
      className={cn(
        "rounded-xl border border-border bg-card p-5 shadow-pop sm:p-6",
        compact && "p-4 shadow-card sm:p-5",
        className
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <fieldset className="flex w-fit gap-1 rounded-lg bg-muted p-1">
          <legend className="sr-only">Trip type</legend>
          {(
            [
              ["round", "Round trip"],
              ["oneway", "One way"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="cursor-pointer rounded-md px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors has-[:checked]:bg-card has-[:checked]:text-foreground has-[:checked]:shadow-xs has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40"
            >
              <input
                type="radio"
                name="trip"
                value={value}
                checked={values.trip === value}
                onChange={() => set("trip", value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </fieldset>

        <Button
          type="button"
          variant={showMap ? "secondary" : "outline"}
          size="sm"
          onClick={() => setShowMap((v) => !v)}
          aria-expanded={showMap}
        >
          <Globe aria-hidden className="size-4" />
          {showMap ? "Hide route atlas" : "Open route atlas"}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* From + To form one pair with a wider gutter that holds the swap button. */}
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2 sm:gap-x-(--pair-gap) [--pair-gap:3rem]">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label htmlFor={id("from")}>From</Label>
              <button
                type="button"
                onClick={swap}
                aria-label="Swap origin and destination"
                className={cn(SWAP_BUTTON, "h-8 gap-1.5 px-3 text-xs font-medium sm:hidden")}
              >
                {swapIcon}
                Swap
              </button>
            </div>
            <div className="relative">
              <AirportCombobox
                id={id("from")}
                value={values.from}
                onChange={(v) => set("from", v)}
                extraAirports={airports}
                placeholder="Any city or IATA"
                {...a11y("from", "from")}
              />
              <button
                type="button"
                onClick={swap}
                aria-label="Swap origin and destination"
                className={cn(
                  SWAP_BUTTON,
                  "absolute left-[calc(100%+var(--pair-gap)/2)] top-1/2 z-10 hidden size-9 -translate-x-1/2 -translate-y-1/2 sm:flex"
                )}
              >
                {swapIcon}
              </button>
            </div>
            {fieldError("from", "from")}
          </div>

          <div>
            <Label htmlFor={id("to")} className="mb-1.5">To</Label>
            <AirportCombobox
              id={id("to")}
              value={values.to}
              onChange={(v) => set("to", v)}
              extraAirports={airports}
              placeholder="Anywhere in the world"
              {...a11y("to", "to")}
            />
            {fieldError("to", "to")}
          </div>
        </div>

        <div>
          <Label htmlFor={id("date")} className="mb-1.5">Depart</Label>
          <DatePicker
            id={id("date")}
            min="today"
            value={values.date}
            onChange={(v) => set("date", v)}
            {...a11y("date", "date")}
          />
          {fieldError("date", "date")}
        </div>

        <div>
          <Label
            htmlFor={id("return")}
            className={cn("mb-1.5", values.trip === "oneway" && "text-muted-foreground")}
          >
            Return
          </Label>
          <DatePicker
            id={id("return")}
            min={values.date || "today"}
            value={values.returnDate}
            disabled={values.trip === "oneway"}
            onChange={(v) => set("returnDate", v)}
            {...a11y("returnDate", "return")}
          />
          {fieldError("returnDate", "return")}
        </div>

        <div>
          <Label htmlFor={id("passengers")} className="mb-1.5">Passengers</Label>
          <SelectMenu
            id={id("passengers")}
            value={String(values.passengers)}
            onChange={(v) => set("passengers", Number(v))}
            options={Array.from({ length: 9 }, (_, i) => i + 1).map((n) => ({
              value: String(n),
              label: `${n} ${n === 1 ? "passenger" : "passengers"}`,
            }))}
          />
        </div>

        <div>
          <Label htmlFor={id("cabin")} className="mb-1.5">Cabin</Label>
          <SelectMenu
            id={id("cabin")}
            value={values.cabin}
            onChange={(v) => set("cabin", v)}
            options={[{ value: "", label: "Any cabin" }, ...CABINS.map((c) => ({ value: c, label: c }))]}
          />
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-2">
          <Button type="submit" variant="brand" size="lg" className="w-full">
            <Search aria-hidden />
            Search flights
          </Button>
        </div>
      </div>

      {showMap ? (
        <RouteAtlasMap
          from={values.from}
          to={values.to}
          onSelectFrom={(code) => set("from", code)}
          onSelectTo={(code) => set("to", code)}
          className="mt-5 sm:mt-6"
        />
      ) : null}
    </form>
  );
}
