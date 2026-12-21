import { Container, Section } from "@/components/layout/Container";

const STEPS = [
  ["Search", "Pick your route, dates and passengers."],
  ["Compare", "Sort and filter by price, time, stops and airline."],
  [
    "Reserve",
    "Add passenger details and get a booking reference you can look up any time.",
  ],
] as const;

export default function HowItWorks() {
  return (
    <Section>
      <Container>
        <div className="mb-8 sm:mb-10">
          <p className="text-eyebrow mb-3 text-brand-ink">Process</p>
          <h2 className="text-headline">How it works</h2>
        </div>
        <ol className="grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="group border-t border-border pt-6 transition-colors duration-300 hover:border-brand-ink">
              <p className="text-sm font-medium tabular-nums text-brand-ink">
                0{i + 1}
              </p>
              <h3 className="text-title mt-3">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {body}
              </p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
