"use client";

import AskAboutFlight from "@/components/ai/AskAboutFlight";
import EwalletDialog from "@/components/booking/EwalletDialog";
import SeatMap from "@/components/booking/SeatMap";
import BookingOverlay from "@/components/layout/BookingOverlay";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, Info, Plane, ShieldCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  FARE_TIERS,
  FARE_TIER_SPECS,
  computeFareBreakdown,
  type FareTier,
} from "@/lib/bookings/pricing";
import {
  IN_PERSON_PAYMENT_METHODS,
  ONLINE_PAYMENT_METHODS,
  PAYMENT_LABELS,
  isOnlineMethod,
  type PaymentMethod,
} from "@/lib/bookings/payment";
import {
  rememberBooking,
  saveConfirmation,
} from "@/lib/bookings/clientStore";
import type { CabinClass } from "@/lib/bookings/seats";
import type { PublicBooking } from "@/lib/bookings/serialize";
import { normalizeDate } from "@/lib/flights/search";
import { formatDateShort, formatPeso, formatTime12 } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  MAX_PASSENGERS,
  SEAT_PREFERENCES,
  bookingInputSchema,
  type BookingInput,
} from "@/lib/validation/booking";
import type { Flight } from "@/types/flight";

type Errors = Record<string, string>;

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5">
        {label}
      </Label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function StepTitle({ step, title }: { step: string; title: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <span
        className="text-xs font-medium tracking-[0.18em] text-brand-ink tabular-nums"
        style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
      >
        {step}
      </span>
      <h2 className="text-title">{title}</h2>
    </div>
  );
}

export default function BookingForm({
  flight,
  defaultPassengers,
}: {
  flight: Flight;
  defaultPassengers: number;
}) {
  const router = useRouter();
  const maxPax = Math.max(1, Math.min(MAX_PASSENGERS, flight.availableSeats));
  const cabin = (flight.classType as CabinClass) || "Economy";

  const [passengers, setPassengers] = useState(
    Math.min(Math.max(1, defaultPassengers), maxPax)
  );
  const [fareTier, setFareTier] = useState<FareTier>("Lite");
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [others, setOthers] = useState<string[]>([]);
  const [seatPreference, setSeatPreference] = useState<string>(SEAT_PREFERENCES[0]);
  const [specialRequest, setSpecialRequest] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Card");
  // Card fields are validated client-side and never transmitted to our servers.
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [walletOpen, setWalletOpen] = useState(false);
  const pendingData = useRef<BookingInput | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [idempotencyKey] = useState(createIdempotencyKey);

  // Auto-fill contact details when the passenger is signed in.
  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const u = j?.data?.user;
        if (!active || !u) return;
        setFullName((cur) => cur || u.fullName || "");
        setEmail((cur) => cur || u.email || "");
        setPhone((cur) => cur || u.phone || "");
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const breakdown = computeFareBreakdown({
    unitPrice: flight.price,
    passengers,
    fareTier,
    cabin,
    selectedSeats,
  });
  const total = breakdown.total;
  const date = normalizeDate(flight.departureDate);
  const stops = flight.stops ?? 0;

  const clear = (key: string) =>
    errors[key] && setErrors((e) => ({ ...e, [key]: "" }));

  function handlePassengerChange(next: number) {
    setPassengers(next);
    if (selectedSeats.length > next) {
      setSelectedSeats((prev) => prev.slice(0, next));
    }
    clear("selectedSeats");
  }

  function focusFirst(found: Errors) {
    const first = Object.keys(found).find((k) => found[k]);
    if (first) document.getElementById(`f-${first}`)?.focus();
  }

  function fromPath(path: PropertyKey[]): string {
    if (path[0] === "additionalPassengers" && typeof path[1] === "number") {
      return `additional-${path[1]}`;
    }
    return String(path[0] ?? "form");
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setFormError(null);

    const parsed = bookingInputSchema.safeParse({
      flightNo: flight.flightNo,
      fullName,
      email,
      phone,
      passengers,
      additionalPassengers: Array.from(
        { length: passengers - 1 },
        (_, i) => others[i] ?? ""
      ),
      seatPreference,
      fareTier,
      selectedSeats,
      specialRequest,
      paymentMethod,
      idempotencyKey,
    });

    const found: Errors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = fromPath(issue.path);
        found[key] ||= issue.message;
      }
    }
    if (paymentMethod === "Card") {
      const digits = cardNumber.replace(/\s/g, "");
      if (digits.length < 13 || !/^\d+$/.test(digits)) {
        found.cardNumber = "Enter a valid card number";
      }
      if (!/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/.test(cardExpiry.trim())) found.cardExpiry = "Use MM/YY";
      if (!/^\d{3,4}$/.test(cardCvc.trim())) found.cardCvc = "Enter the 3 or 4 digit code";
    }
    if (!parsed.success || Object.keys(found).length) {
      setErrors(found);
      focusFirst(found);
      return;
    }
    setErrors({});
    if (paymentMethod === "GCash" || paymentMethod === "Maya") {
      pendingData.current = parsed.data;
      setWalletOpen(true);
      return;
    }
    await place(parsed.data);
  }

  async function place(data: BookingInput) {
    setBusy(true);

    try {
      if (isOnlineMethod(paymentMethod)) await new Promise((r) => setTimeout(r, 1200));
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();

      if (!res.ok) {
        const fields = result?.details?.fields as
          | { path: string; message: string }[]
          | undefined;
        if (fields?.length) {
          const found: Errors = {};
          for (const f of fields) {
            const [head, idx] = f.path.split(".");
            found[head === "additionalPassengers" && idx ? `additional-${idx}` : head] ||= f.message;
          }
          setErrors(found);
          focusFirst(found);
        } else {
          setFormError(result?.message || "We couldn't complete your booking.");
          if (result?.code === "SEAT_TAKEN") {
            setSelectedSeats([]);
            router.refresh();
          }
        }
        setBusy(false);
        return;
      }

      const booking = result.data as PublicBooking;
      saveConfirmation(booking);
      rememberBooking({ reference: booking.bookingReference, email: booking.email });
      toast.success("Booking confirmed.");
      router.push(`/booking/success?ref=${encodeURIComponent(booking.bookingReference)}`);
      return;
    } catch {
      setFormError("Network problem. Your booking was not placed. Please try again.");
    }
    setBusy(false);
  }

  const a11y = (key: string) => ({
    id: `f-${key}`,
    "aria-invalid": errors[key] ? (true as const) : undefined,
    "aria-describedby": errors[key] ? `f-${key}-error` : undefined,
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_23rem] lg:gap-8">
      <BookingOverlay show={busy} />
      {paymentMethod === "GCash" || paymentMethod === "Maya" ? (
        <EwalletDialog
          open={walletOpen}
          onOpenChange={setWalletOpen}
          method={paymentMethod}
          amount={total}
          paymentRef={idempotencyKey.slice(0, 8).toUpperCase()}
          onConfirm={() => {
            setWalletOpen(false);
            if (pendingData.current) void place(pendingData.current);
          }}
        />
      ) : null}

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        {formError ? (
          <div
            role="alert"
            className="flex gap-3 rounded-xl border border-destructive/30 bg-danger-soft p-4 text-sm text-danger-ink"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-medium">{formError}</p>
              <p className="mt-1 opacity-80">
                <Link href={`/flights/${encodeURIComponent(flight.flightNo)}`} className="underline">
                  Back to this flight
                </Link>{" "}
                or{" "}
                <Link href="/flights" className="underline">
                  search other flights
                </Link>
                .
              </p>
            </div>
          </div>
        ) : null}

        {/* Step 01: Contact & Passengers */}
        <fieldset className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <legend className="sr-only">Passenger details</legend>
          <StepTitle step="01" title="Passenger details" />
          <Field {...{ id: "f-fullName", label: "Lead passenger full name", error: errors.fullName, hint: "As shown on government ID or passport" }}>
            <Input {...a11y("fullName")} autoComplete="name" value={fullName}
              onChange={(e) => { setFullName(e.target.value); clear("fullName"); }} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field {...{ id: "f-email", label: "Email", error: errors.email, hint: "Used for e-ticket, check-in & lookup" }}>
              <Input {...a11y("email")} type="email" autoComplete="email" value={email}
                onChange={(e) => { setEmail(e.target.value); clear("email"); }} />
            </Field>
            <Field {...{ id: "f-phone", label: "Mobile number", error: errors.phone }}>
              <Input {...a11y("phone")} type="tel" autoComplete="tel" placeholder="+63 917 123 4567" value={phone}
                onChange={(e) => { setPhone(e.target.value); clear("phone"); }} />
            </Field>
          </div>
          <Field {...{ id: "f-passengers", label: "Number of passengers", hint: `${flight.availableSeats} seat${flight.availableSeats === 1 ? "" : "s"} currently available` }}>
            <NativeSelect id="f-passengers" value={passengers}
              onChange={(e) => handlePassengerChange(Number(e.target.value))}>
              {Array.from({ length: maxPax }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "passenger" : "passengers"}
                </option>
              ))}
            </NativeSelect>
          </Field>
          {passengers > 1 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {Array.from({ length: passengers - 1 }, (_, i) => (
                <Field key={i} {...{ id: `f-additional-${i}`, label: `Passenger ${i + 2} full name`, error: errors[`additional-${i}`] }}>
                  <Input {...a11y(`additional-${i}`)} value={others[i] ?? ""}
                    onChange={(e) => {
                      setOthers((prev) => {
                        const next = [...prev];
                        next[i] = e.target.value;
                        return next;
                      });
                      clear(`additional-${i}`);
                    }} />
                </Field>
              ))}
            </div>
          ) : null}
        </fieldset>

        {/* Step 02: Fare Bundle */}
        <fieldset className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <legend className="sr-only">Fare bundle</legend>
          <StepTitle step="02" title="Choose fare bundle" />
          <div className="grid gap-3.5 md:grid-cols-3">
            {FARE_TIERS.map((tierId) => {
              const spec = FARE_TIER_SPECS[tierId];
              const active = fareTier === tierId;
              return (
                <label
                  key={tierId}
                  className={cn(
                    "flex cursor-pointer flex-col rounded-xl border p-4 transition-colors",
                    active
                      ? "border-foreground bg-surface ring-1 ring-foreground/20"
                      : "border-border hover:border-foreground/30 hover:bg-surface/60"
                  )}
                >
                  <input
                    type="radio"
                    name="fareTier"
                    value={tierId}
                    checked={active}
                    onChange={() => setFareTier(tierId)}
                    className="sr-only"
                  />
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-semibold">{spec.name}</span>
                    <span className="text-sm font-semibold tabular-nums text-brand-ink">
                      {spec.surcharge === 0 ? "Included" : `+${formatPeso(spec.surcharge)}`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{spec.tagline}</p>
                  <ul className="mt-3.5 space-y-2 border-t border-border pt-3.5 text-xs text-muted-foreground">
                    {spec.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-1.5">
                        <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-brand-ink" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Step 03: Interactive Cabin Seat Selection */}
        <fieldset className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <legend className="sr-only">Seat selection</legend>
          <StepTitle step="03" title="Select cabin seats" />
          <SeatMap
            cabin={cabin}
            passengers={passengers}
            fareTier={fareTier}
            occupiedSeats={flight.occupiedSeats ?? []}
            selectedSeats={selectedSeats}
            onChange={(seats) => {
              setSelectedSeats(seats);
              clear("selectedSeats");
            }}
            seatPreference={seatPreference}
            error={errors.selectedSeats}
          />
          <div className="grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
            <Field {...{ id: "f-seatPreference", label: "Fallback preference", hint: "Used if seats are auto-assigned at check-in" }}>
              <NativeSelect id="f-seatPreference" value={seatPreference}
                onChange={(e) => setSeatPreference(e.target.value)}>
                {SEAT_PREFERENCES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field {...{ id: "f-specialRequest", label: "Special assistance or meal note", error: errors.specialRequest }}>
              <Textarea {...a11y("specialRequest")} rows={2} maxLength={500}
                placeholder="Dietary needs, wheelchair, or notes" value={specialRequest}
                onChange={(e) => { setSpecialRequest(e.target.value); clear("specialRequest"); }} />
            </Field>
          </div>
        </fieldset>

        {/* Step 04: Payment */}
        <fieldset className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <legend className="sr-only">Payment</legend>
          <StepTitle step="04" title="Payment" />
          <div className="grid gap-5 sm:grid-cols-2">
            {([
              ["Instant e-ticket", ONLINE_PAYMENT_METHODS],
              ["Pay in person", IN_PERSON_PAYMENT_METHODS],
            ] as const).map(([group, methods]) => (
              <div key={group} role="radiogroup" aria-label={group} className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">{group}</p>
                {methods.map((m) => (
                  <label
                    key={m}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors ${
                      paymentMethod === m ? "border-foreground bg-muted" : "border-border hover:bg-muted/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={m}
                      checked={paymentMethod === m}
                      onChange={() => setPaymentMethod(m)}
                      className="accent-[var(--brand)]"
                    />
                    {PAYMENT_LABELS[m]}
                  </label>
                ))}
              </div>
            ))}
          </div>

          {paymentMethod === "Card" ? (
            <div className="space-y-4 border-t border-border pt-5">
              <Field {...{ id: "f-cardNumber", label: "Card number", error: errors.cardNumber }}>
                <Input {...a11y("cardNumber")} inputMode="numeric" autoComplete="off" placeholder="4242 4242 4242 4242" value={cardNumber}
                  onChange={(e) => { setCardNumber(e.target.value); clear("cardNumber"); }} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field {...{ id: "f-cardExpiry", label: "Expiry (MM/YY)", error: errors.cardExpiry }}>
                  <Input {...a11y("cardExpiry")} inputMode="numeric" autoComplete="off" placeholder="12/29" value={cardExpiry}
                    onChange={(e) => { setCardExpiry(e.target.value); clear("cardExpiry"); }} />
                </Field>
                <Field {...{ id: "f-cardCvc", label: "CVC", error: errors.cardCvc }}>
                  <Input {...a11y("cardCvc")} inputMode="numeric" autoComplete="off" placeholder="123" value={cardCvc}
                    onChange={(e) => { setCardCvc(e.target.value); clear("cardCvc"); }} />
                </Field>
              </div>
            </div>
          ) : null}

          <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {isOnlineMethod(paymentMethod)
                ? paymentMethod === "Card"
                  ? "Sandbox checkout enabled: no real card is charged and card details are never sent to our servers."
                  : `Continue to ${paymentMethod} verification to issue your instant e-ticket and unlock online check-in.`
                : paymentMethod === "Airport counter"
                  ? "Your seats are held immediately. Settle payment at the Jetour airport counter before check-in."
                  : "Your seats are held immediately. Settle payment at any Jetour ticket office before departure."}
            </span>
          </p>
        </fieldset>

        <div className="flex justify-end">
          <Button type="submit" variant="brand" size="lg" disabled={busy} className="sm:min-w-56">
            {busy
              ? isOnlineMethod(paymentMethod) ? "Processing payment…" : "Confirming…"
              : isOnlineMethod(paymentMethod)
                ? paymentMethod === "Card" ? `Pay ${formatPeso(total, true)}` : `Continue to ${paymentMethod} · ${formatPeso(total, true)}`
                : `Confirm reservation · ${formatPeso(total, true)}`}
          </Button>
        </div>
      </form>

      {/* Sticky Itinerary & Itemized Fare Breakdown */}
      <aside aria-label="Booking summary" className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-title">Fare summary</h2>
            <span
              className="rounded-md border border-border bg-surface px-2 py-0.5 text-[0.6875rem] font-medium uppercase tracking-wider text-brand-ink"
              style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
            >
              {fareTier}
            </span>
          </div>

          <p className="mt-4 text-2xl font-semibold tracking-tight">
            {flight.originCode} → {flight.destinationCode}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {flight.origin} to {flight.destination}
          </p>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <dt className="mt-0.5">
                <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
                <span className="sr-only">Departure</span>
              </dt>
              <dd>
                {date ? formatDateShort(date) : flight.departureDate} ·{" "}
                {formatTime12(flight.departureTime)} → {formatTime12(flight.arrivalTime)}
              </dd>
            </div>
            <div className="flex items-start gap-3">
              <dt className="mt-0.5">
                <Plane className="size-4 text-muted-foreground" aria-hidden />
                <span className="sr-only">Flight</span>
              </dt>
              <dd>
                {flight.airline} {flight.flightNo} · {flight.classType} · {flight.duration} ·{" "}
                {stops === 0 ? "Nonstop" : `${stops} stop${stops > 1 ? "s" : ""}`}
              </dd>
            </div>
          </dl>

          <div className="mt-5 space-y-2.5 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Base fare ({passengers} pax)</span>
              <span className="tabular-nums">{formatPeso(breakdown.baseFare, true)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Airport &amp; aviation fees</span>
              <span className="tabular-nums">{formatPeso(breakdown.taxesAndFees, true)}</span>
            </div>
            {breakdown.bundleFee > 0 ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">{fareTier} fare bundle</span>
                <span className="tabular-nums">{formatPeso(breakdown.bundleFee, true)}</span>
              </div>
            ) : null}
            {selectedSeats.length > 0 ? (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Seats ({selectedSeats.join(", ")})
                </span>
                <span className="tabular-nums">
                  {breakdown.seatFee > 0 ? formatPeso(breakdown.seatFee, true) : "Included"}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between text-muted-foreground">
              <span>Baggage</span>
              <span>
                {flight.baggage}
                {FARE_TIER_SPECS[fareTier].extraBaggageKg > 0
                  ? ` + ${FARE_TIER_SPECS[fareTier].extraBaggageKg}kg`
                  : ""}{" "}
                / pax
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatPeso(total, true)}</span>
            </div>
            <p className="flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 shrink-0 text-brand-ink" aria-hidden />
              All-inclusive Philippine peso fare. Seat inventory locked on confirmation.
            </p>
          </div>
          <AskAboutFlight flightNo={flight.flightNo} />
        </div>
      </aside>
    </div>
  );
}
