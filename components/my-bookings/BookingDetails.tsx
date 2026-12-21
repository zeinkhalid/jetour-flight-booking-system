import BookingTicket from "@/components/booking/BookingTicket";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/bookings/payment";
import type { PublicBooking } from "@/lib/bookings/serialize";
import { normalizeDate } from "@/lib/flights/search";
import { formatDateShort, formatPeso, formatTime12 } from "@/lib/format";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function formatEventTime(iso: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

/** Read-only booking summary shared by the confirmation page and Manage booking. */
export default function BookingDetails({
  booking,
  actions,
}: {
  booking: PublicBooking;
  actions?: React.ReactNode;
}) {
  const date = normalizeDate(booking.departureDate);
  const travellers = [booking.fullName, ...booking.additionalPassengers];
  const cancelled = booking.status === "Cancelled";
  const checkedIn = Boolean(booking.checkedInAt);

  return (
    <div className="space-y-8">
      {/* Boarding pass / e-ticket is issued once the booking is confirmed AND paid. */}
      {booking.status === "Confirmed" && booking.paymentStatus === "Paid" ? (
        <BookingTicket booking={booking} />
      ) : null}

      {booking.status === "Confirmed" && booking.paymentStatus !== "Paid" ? (
        <section
          aria-label="Payment pending"
          className="rounded-xl border border-dashed border-border bg-card p-6 text-center shadow-card sm:p-8"
        >
          <p className="text-eyebrow text-muted-foreground">Boarding pass locked</p>
          <h2 className="mt-2 text-title">Complete payment to unlock check-in</h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
            Your seats are held. Present reference{" "}
            <span className="font-semibold tracking-wider text-foreground">{booking.bookingReference}</span> and settle{" "}
            <span className="font-semibold text-foreground">{formatPeso(booking.totalAmount, true)}</span>{" "}
            {booking.paymentMethod === "Jetour office" ? "at a Jetour ticket office" : "at the Jetour airport counter"}.
            Once payment is recorded, your scannable QR boarding pass and online check-in unlock here.
          </p>
        </section>
      ) : null}

      <section
        aria-label={`Booking ${booking.bookingReference}`}
        className="rounded-xl border border-border bg-card shadow-card"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
          <div>
            <p className="text-eyebrow text-muted-foreground">Booking reference</p>
            <p className="mt-1.5 text-xl font-semibold tracking-wider tabular-nums">
              {booking.bookingReference}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{booking.fareTier} fare</Badge>
            {checkedIn ? <Badge variant="success">Checked in</Badge> : null}
            <StatusBadge status={booking.status} />
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-4">
            <p className="text-2xl font-semibold tracking-tight">{booking.route}</p>
            <p className="text-sm text-muted-foreground">
              {booking.flightNo} · {booking.classType}
            </p>
          </div>

          <dl className="divide-y divide-border">
            <Row label="Departure">
              {date ? formatDateShort(date) : booking.departureDate} ·{" "}
              {formatTime12(booking.departureTime)}
            </Row>
            <Row label={`Passenger${travellers.length > 1 ? "s" : ""}`}>
              <ul className="space-y-0.5">
                {travellers.map((name, i) => (
                  <li key={`${name}-${i}`}>
                    {name}
                    {booking.selectedSeats[i] ? (
                      <span className="ml-2 font-mono text-xs font-semibold text-brand-ink">
                        Seat {booking.selectedSeats[i]}
                      </span>
                    ) : null}
                    {i === 0 ? <span className="text-muted-foreground"> (lead)</span> : null}
                  </li>
                ))}
              </ul>
            </Row>
            <Row label="Seats">
              {booking.selectedSeats.length > 0 ? (
                <span className="font-mono font-semibold">{booking.selectedSeats.join(", ")}</span>
              ) : (
                <span className="text-muted-foreground">
                  Assigned at check-in ({booking.seatPreference})
                </span>
              )}
            </Row>
            {checkedIn ? (
              <Row label="Boarding">
                <span className="font-medium">
                  {booking.boardingGate ?? "TBA"} · {booking.boardingGroup ?? "Group 3"}
                  {booking.boardingTime ? ` · Boards ${formatTime12(booking.boardingTime)}` : ""}
                  {booking.boardingSequence ? ` · ${booking.boardingSequence}` : ""}
                </span>
              </Row>
            ) : null}
            <Row label="Contact">
              {booking.email}
              <br />
              <span className="text-muted-foreground">{booking.phone}</span>
            </Row>
            {booking.specialRequest ? (
              <Row label="Special request">{booking.specialRequest}</Row>
            ) : null}
            {booking.fareBreakdown ? (
              <Row label="Fare breakdown">
                <div className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex justify-between gap-4">
                    <span>Base fare</span>
                    <span className="tabular-nums text-foreground">{formatPeso(booking.fareBreakdown.baseFare, true)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span>Airport &amp; aviation fees</span>
                    <span className="tabular-nums text-foreground">{formatPeso(booking.fareBreakdown.taxesAndFees, true)}</span>
                  </div>
                  {booking.fareBreakdown.bundleFee > 0 ? (
                    <div className="flex justify-between gap-4">
                      <span>{booking.fareTier} fare bundle</span>
                      <span className="tabular-nums text-foreground">{formatPeso(booking.fareBreakdown.bundleFee, true)}</span>
                    </div>
                  ) : null}
                  {booking.fareBreakdown.seatFee > 0 ? (
                    <div className="flex justify-between gap-4">
                      <span>Seat selection</span>
                      <span className="tabular-nums text-foreground">{formatPeso(booking.fareBreakdown.seatFee, true)}</span>
                    </div>
                  ) : null}
                </div>
              </Row>
            ) : null}
            <Row label={cancelled ? "Amount (cancelled)" : "Total paid / due"}>
              <span className={`font-semibold tabular-nums ${cancelled ? "line-through" : ""}`}>
                {formatPeso(booking.totalAmount, true)}
              </span>
            </Row>
            <Row label="Payment">
              {booking.paymentStatus === "Paid" ? "Paid" : "Pay later"}
              <span className="ml-2 text-muted-foreground">
                via {PAYMENT_LABELS[booking.paymentMethod as PaymentMethod] ?? booking.paymentMethod}
              </span>
            </Row>
          </dl>

          {booking.auditLog.length > 0 ? (
            <div className="mt-6 border-t border-border pt-5">
              <p className="text-eyebrow mb-3 text-muted-foreground">Reservation timeline</p>
              <ol className="space-y-2 text-xs">
                {booking.auditLog.map((item, idx) => (
                  <li key={`${item.event}-${idx}`} className="flex items-baseline justify-between gap-4">
                    <span className="text-foreground">{item.detail}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {formatEventTime(item.at)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>

        {actions ? <div className="border-t border-border p-5 sm:p-6">{actions}</div> : null}
      </section>
    </div>
  );
}
