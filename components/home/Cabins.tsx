import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Container, Section } from "@/components/layout/Container";

const CABINS = [
  {
    code: "CLASS Y",
    name: "Economy",
    baggage: "15–20kg",
    blurb: "Everything you need at the lowest fare, with a checked bag included.",
  },
  {
    code: "CLASS W",
    name: "Premium Economy",
    baggage: "30kg",
    blurb: "More baggage and a calmer evening departure for a little extra.",
  },
  {
    code: "CLASS J",
    name: "Business",
    baggage: "40kg",
    blurb: "Our top cabin on long-haul routes, with the largest baggage allowance.",
  },
] as const;

export default function Cabins() {
  return (
    <Section id="cabins" className="scroll-mt-20 bg-surface">
      <Container>
        <div className="mb-8 sm:mb-10">
          <p className="text-eyebrow mb-3 text-brand-ink">Cabins</p>
          <h2 className="text-headline">Pick how you fly</h2>
        </div>
        <ul className="grid gap-5 md:grid-cols-3 md:gap-6">
          {CABINS.map((c) => (
            <li key={c.name}>
              <Link
                href={`/flights?cabin=${encodeURIComponent(c.name)}`}
                className="group flex h-full flex-col rounded-xl border border-border bg-card p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:border-foreground/30 hover:shadow-pop sm:p-8"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p
                      className="mb-2 text-[0.6875rem] uppercase tracking-[0.18em] text-brand-ink"
                      style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
                    >
                      {c.code}
                    </p>
                    <h3 className="text-title">{c.name}</h3>
                  </div>
                  <ArrowUpRight
                    className="size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
                    aria-hidden
                  />
                </div>
                <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{c.blurb}</p>
                <p className="mt-6 flex items-center justify-between border-t border-border pt-4 text-sm">
                  <span className="text-muted-foreground">Checked baggage</span>
                  <span className="font-medium tabular-nums">{c.baggage}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
