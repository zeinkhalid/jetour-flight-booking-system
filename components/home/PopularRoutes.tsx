import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Container, Section } from "@/components/layout/Container";
import { formatPeso } from "@/lib/format";
import type { NetworkSummary } from "@/lib/flights/service";

import { GLOBAL_AIRPORTS, findGlobalAirport } from "@/lib/airports/catalog";

// Local editorial photography mapped by IATA airport code (including secondary metro airports).
const PHOTOS: Record<string, string> = {
  MNL: "/images/manila.jpg",
  CEB: "/images/cebu.jpg",
  DVO: "/images/davao.jpg",
  HKG: "/images/hong-kong.jpg",
  KUL: "/images/kuala-lumpur.jpg",
  NRT: "/images/tokyo.jpg",
  HND: "/images/tokyo.jpg",
  ICN: "/images/seoul.jpg",
  GMP: "/images/seoul.jpg",
  SIN: "/images/singapore.jpg",
  BKK: "/images/bangkok.jpg",
  DMK: "/images/bangkok.jpg",
  CDG: "/images/paris.jpg",
  ORY: "/images/paris.jpg",
  JFK: "/images/new-york.jpg",
  EWR: "/images/new-york.jpg",
  LGA: "/images/new-york.jpg",
  LHR: "/images/london.jpg",
  LGW: "/images/london.jpg",
  SYD: "/images/sydney.jpg",
};

const GLOBAL_SPOTLIGHT = ["NRT", "CDG", "JFK", "LHR", "SIN", "SYD"];

export default function PopularRoutes({
  network,
}: {
  network: NetworkSummary;
}) {
  const seen = new Set<string>();
  const places: { code: string; city: string; country: string }[] = [];
  for (const d of network.destinations) {
    if (seen.has(d.code)) continue;
    seen.add(d.code);
    const meta = findGlobalAirport(d.code);
    places.push({ code: d.code, city: d.city, country: meta?.country ?? "Global" });
    if (places.length >= 6) break;
  }
  for (const code of GLOBAL_SPOTLIGHT) {
    if (places.length >= 6) break;
    if (seen.has(code)) continue;
    const meta = GLOBAL_AIRPORTS.find((a) => a.code === code);
    if (!meta) continue;
    seen.add(code);
    places.push({ code: meta.code, city: meta.city, country: meta.country });
  }

  return (
    <Section id="destinations" className="scroll-mt-20">
      <Container>
        <div className="mb-8 flex items-end justify-between gap-4 sm:mb-10">
          <div>
            <p className="text-eyebrow mb-3 text-brand-ink">Destinations</p>
            <h2 className="text-headline">Where to next</h2>
          </div>
          <Link
            href="/flights"
            className="hidden text-sm font-medium text-brand-ink hover:underline sm:block"
          >
            All flights
          </Link>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
          {places.map((p) => {
            const photo = PHOTOS[p.code];
            const price = network.fromPrice[p.code];
            return (
              <li key={p.code}>
                <Link
                  href={`/flights?to=${p.code}`}
                  className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-muted shadow-card ring-1 ring-border transition-[transform,box-shadow,ring-color] duration-300 ease-out hover:-translate-y-1 hover:shadow-pop hover:ring-foreground/30 sm:aspect-[4/5]"
                >
                  {photo ? (
                    <Image
                      src={photo}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 33vw, 100vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    />
                  ) : (
                    <div
                      aria-hidden
                      className="absolute inset-0 flex flex-col justify-between bg-[#0c0c0f] p-5 text-white"
                    >
                      <span />
                      <span
                        className="self-end text-7xl font-semibold tracking-tighter text-white/12"
                        style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
                      >
                        {p.code}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />
                  <span
                    aria-hidden
                    className="absolute left-4 top-4 rounded-md bg-black/55 px-2 py-1 text-[0.6875rem] font-medium tracking-[0.18em] text-white/90 backdrop-blur-xs"
                    style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
                  >
                    {p.code}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white">
                    <div>
                      <p className="text-lg font-semibold leading-tight">
                        {p.city}
                      </p>
                      <p className="mt-0.5 text-sm text-white/80">
                        {price !== undefined
                          ? `From ${formatPeso(price)}`
                          : p.country}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="size-5 opacity-80 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </div>
                  <span className="sr-only">Flights to {p.city}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}
