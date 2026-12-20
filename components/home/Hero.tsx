import Image from "next/image";

import { Container } from "@/components/layout/Container";
import FlightSearchForm from "@/components/search/FlightSearchForm";
import type { Airport } from "@/lib/flights/service";

export default function Hero({ airports }: { airports: Airport[] }) {
  return (
    <section className="relative isolate overflow-hidden pb-14 pt-28 sm:pb-20 sm:pt-36">
      <Image
        src="/images/bg.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover opacity-80 dark:opacity-45"
      />
      {/* Editorial photo scrim: deep obsidian top so white masthead stays crisp in both dark and light mode, fading smoothly into the page canvas below. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-b from-[#09090b]/75 via-[#09090b]/60 to-background"
      />
      <Container>
        <div className="max-w-3xl text-[#f5f5f3]">
          <p
            className="page-enter mb-4 text-[0.6875rem] font-medium uppercase tracking-[0.26em] text-[#d4b078]"
            style={{ fontFamily: 'var(--font-board), "Courier New", monospace', animationDelay: "40ms" }}
          >
            Jetour Global Network · 69 Hubs · 6 Continents
          </p>
          <h1
            className="page-enter text-display text-balance"
            style={{ animationDelay: "110ms" }}
          >
            Fly anywhere on Earth.
            <span className="block font-light text-white/75">Plot your route, pick your seat.</span>
          </h1>
          <p
            className="page-enter mt-5 max-w-xl text-base leading-7 text-white/75 text-pretty sm:text-lg sm:leading-8"
            style={{ animationDelay: "180ms" }}
          >
            Search any international city pair on the route atlas, compare all-in fares, select your exact cabin seat, and board with an instant QR pass.
          </p>
        </div>
        <div className="page-enter mt-10 sm:mt-14" style={{ animationDelay: "240ms" }}>
          <FlightSearchForm airports={airports} />
        </div>
      </Container>
    </section>
  );
}
