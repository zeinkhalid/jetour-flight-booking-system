"use client";

import { useMemo, useRef, useState } from "react";
import { Download, Printer } from "lucide-react";
import qrcode from "qrcode-generator";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { PublicBooking } from "@/lib/bookings/serialize";
import { normalizeDate } from "@/lib/flights/search";
import { formatTime12 } from "@/lib/format";

// One SVG is both the on-screen boarding pass and the saved PNG image, so they never drift apart.
// Literal colors and system fonts are used so canvas serialization stays crisp in every browser.
const W = 440;
const H = 940;
const FONT = "Helvetica, Arial, sans-serif";
const MONO = '"Courier New", Courier, monospace';

const TOP =
  "M60 36H198A22 22 0 0 0 242 36H380A24 24 0 0 1 404 60V460A24 24 0 0 1 380 484H60A24 24 0 0 1 36 460V60A24 24 0 0 1 60 36Z";
const BOTTOM =
  "M60 496H380A24 24 0 0 1 404 520V880A24 24 0 0 1 380 904H242A22 22 0 0 0 198 904H60A24 24 0 0 1 36 880V520A24 24 0 0 1 60 496Z";

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function splitRoute(route: string): { code: string; city: string }[] {
  return route.split(/→|->|\bto\b/i).map((part) => {
    const p = part.trim();
    const paren = p.match(/^(.*?)\s*\(([A-Za-z]{3})\)$/);
    if (paren) return { code: paren[2].toUpperCase(), city: paren[1] };
    if (/^[A-Za-z]{3}$/.test(p)) return { code: p.toUpperCase(), city: "" };
    return { code: p.slice(0, 3).toUpperCase(), city: p };
  });
}

function shortDay(iso: string): string {
  const d = normalizeDate(iso);
  if (!d) return iso;
  return new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(`${d}T00:00:00Z`))
    .toUpperCase();
}

function Field({ x, y, label, value }: { x: number; y: number; label: string; value: string }) {
  return (
    <g fontFamily={FONT}>
      <text x={x} y={y} fontSize="10" letterSpacing="1.8" fill="#ffffff" fillOpacity="0.48">
        {label}
      </text>
      <text x={x} y={y + 23} fontSize="17" fontWeight="500" fill="#f5f5f3">
        {value}
      </text>
    </g>
  );
}

export default function BookingTicket({ booking }: { booking: PublicBooking }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [busy, setBusy] = useState(false);

  const [from, to] = splitRoute(booking.route);
  const ref = booking.bookingReference;
  const checkedIn = Boolean(booking.checkedInAt);
  const seatLabel = booking.selectedSeats.length
    ? booking.selectedSeats.join(", ")
    : booking.seatPreference.replace(/ seat$/i, "").replace(/^Any available$/i, "Assign @ Gate");
  const gate = booking.boardingGate ?? "TBA";
  const group = booking.boardingGroup ?? "Group 3";
  const boardingAt = booking.boardingTime ? formatTime12(booking.boardingTime) : formatTime12(booking.departureTime);

  const qrData = useMemo(() => {
    const payload = [
      "JT1",
      ref,
      booking.flightNo,
      `${from?.code ?? ""}-${to?.code ?? ""}`,
      normalizeDate(booking.departureDate) ?? booking.departureDate,
      booking.selectedSeats.join("+") || "AUTO",
      `PAX${booking.passengers}`,
      checkedIn ? "CI" : "OK",
    ].join("|");
    const qr = qrcode(0, "M");
    qr.addData(payload);
    qr.make();
    const n = qr.getModuleCount();
    const cells: [number, number][] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) cells.push([c, r]);
      }
    }
    return { size: n, cells };
  }, [ref, booking.flightNo, booking.departureDate, booking.selectedSeats, booking.passengers, from?.code, to?.code, checkedIn]);

  async function toPng(): Promise<Blob> {
    const svg = svgRef.current;
    if (!svg) throw new Error("Ticket not ready");
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not render the boarding pass"));
        img.src = url;
      });
      const scale = 3;
      const canvas = document.createElement("canvas");
      canvas.width = W * scale;
      canvas.height = H * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Export failed"))), "image/png")
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function save() {
    setBusy(true);
    try {
      const blob = await toPng();
      const name = `jetour-boarding-pass-${ref}.png`;
      const file = new File([blob], name, { type: "image/png" });
      if (
        window.matchMedia("(pointer: coarse)").matches &&
        navigator.canShare?.({ files: [file] })
      ) {
        await navigator.share({ files: [file], title: `Jetour boarding pass ${ref}` });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast.success("Boarding pass saved as PNG.");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error("Couldn't save the boarding pass. Try printing or a screenshot.");
    } finally {
      setBusy(false);
    }
  }

  const qrSizePx = 112;
  const qrPad = 8;
  const qrX = 256;
  const qrY = 742;
  const cellPx = (qrSizePx - qrPad * 2) / qrData.size;

  return (
    <section aria-label="Your boarding pass" className="mx-auto w-full max-w-sm">
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        role="img"
        aria-label={`Boarding pass ${ref}: ${from?.code} to ${to?.code}, flight ${booking.flightNo}, ${shortDay(booking.departureDate)} at ${formatTime12(booking.departureTime)}`}
        className="h-auto w-full overflow-hidden rounded-2xl border border-border shadow-pop"
      >
        <rect width={W} height={H} fill="#09090b" />

        {/* Matte carbon ticket halves */}
        <path d={TOP} fill="#121216" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1" />
        <path d={BOTTOM} fill="#121216" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1" />
        <line x1="56" y1="490" x2="384" y2="490" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="4 6" />

        {/* Masthead */}
        <text x="64" y="84" fontFamily={MONO} fontSize="11" letterSpacing="3.5" fill="#d4b078">
          JETOUR AIRWAYS
        </text>
        <text x="376" y="84" textAnchor="end" fontFamily={MONO} fontSize="10" letterSpacing="2" fill="#ffffff" fillOpacity="0.55">
          {booking.fareTier.toUpperCase()} · {booking.boardingSequence ?? "E-TICKET"}
        </text>

        {/* Route IATA codes */}
        <g fontFamily={FONT} textAnchor="middle" fontWeight="600" fontSize="58" letterSpacing="-2" fill="#f5f5f3">
          <text x="112" y="220">{from?.code}</text>
          <text x="328" y="220">{to?.code}</text>
        </g>
        <path d="M190 204H250M241 195L250 204L241 213" fill="none" stroke="#d4b078" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        <g fontFamily={FONT} textAnchor="middle" fontSize="13" fill="#ffffff" fillOpacity="0.55">
          <text x="112" y="248">{clip(from?.city ?? "", 14)}</text>
          <text x="328" y="248">{clip(to?.city ?? "", 14)}</text>
        </g>

        {/* Flight strip */}
        <line x1="64" y1="292" x2="376" y2="292" stroke="#ffffff" strokeOpacity="0.08" />
        <Field x={64} y={326} label="FLIGHT" value={booking.flightNo} />
        <Field x={176} y={326} label="CABIN" value={clip(booking.classType, 12)} />
        <Field x={306} y={326} label="GROUP" value={group} />

        {/* Status pill */}
        <circle cx="72" cy="426" r="3.5" fill={checkedIn ? "#5fd397" : "#d4b078"} />
        <text x="86" y="430" fontFamily={MONO} fontSize="11" letterSpacing="2.4" fill="#f5f5f3" fillOpacity="0.88">
          {checkedIn ? "CHECKED IN · BOARDING PASS" : "CONFIRMED · READY FOR CHECK-IN"}
        </text>

        {/* Bottom stub: operational boarding details */}
        <Field x={64} y={544} label="DATE" value={shortDay(booking.departureDate)} />
        <Field x={172} y={544} label={checkedIn ? "BOARDING" : "DEPARTS"} value={boardingAt} />
        <Field x={296} y={544} label="GATE" value={gate} />

        <Field x={64} y={616} label="PASSENGER" value={clip(booking.fullName, 18)} />
        <Field x={296} y={616} label="PAX" value={String(booking.passengers)} />

        <Field x={64} y={684} label="SEAT(S)" value={clip(seatLabel, 24)} />

        <line x1="64" y1="726" x2="376" y2="726" stroke="#ffffff" strokeOpacity="0.1" />

        {/* Reference + Real Scannable QR Code */}
        <text x={64} y={766} fontFamily={FONT} fontSize="10" letterSpacing="1.8" fill="#ffffff" fillOpacity="0.48">
          BOOKING REFERENCE
        </text>
        <text
          x={64}
          y={802}
          fontFamily={MONO}
          fontWeight="700"
          fontSize={Math.min(24, 175 / (ref.length * 0.62))}
          letterSpacing="2"
          fill="#f5f5f3"
        >
          {ref}
        </text>
        <text x={64} y={838} fontFamily={FONT} fontSize="11" fill="#ffffff" fillOpacity="0.48">
          Present QR at security
        </text>
        <text x={64} y={854} fontFamily={FONT} fontSize="11" fill="#ffffff" fillOpacity="0.48">
          and boarding gate.
        </text>

        {/* Scannable QR matrix */}
        <g transform={`translate(${qrX}, ${qrY})`}>
          <rect width={qrSizePx} height={qrSizePx} rx="8" fill="#ffffff" />
          {qrData.cells.map(([c, r]) => (
            <rect
              key={`${c}-${r}`}
              x={qrPad + c * cellPx}
              y={qrPad + r * cellPx}
              width={cellPx + 0.15}
              height={cellPx + 0.15}
              fill="#09090b"
            />
          ))}
        </g>
      </svg>

      <div className="mt-4 grid grid-cols-2 gap-2.5 print:hidden">
        <Button
          type="button"
          variant="brand"
          size="lg"
          onClick={save}
          disabled={busy}
        >
          <Download aria-hidden />
          {busy ? "Exporting…" : "Save PNG"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => window.print()}
        >
          <Printer aria-hidden />
          Print pass
        </Button>
      </div>
    </section>
  );
}
