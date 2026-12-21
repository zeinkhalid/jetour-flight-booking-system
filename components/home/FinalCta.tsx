import Link from "next/link";

import { Container, Section } from "@/components/layout/Container";
import { Button } from "@/components/ui/button";

export default function FinalCta() {
  return (
    <Section className="pt-0 sm:pt-0 lg:pt-0">
      <Container>
        <div className="grid gap-8 border-t border-border pt-14 sm:pt-16 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:pt-20">
          <div>
            <p className="text-eyebrow mb-3 text-brand-ink">Departures</p>
            <h2 className="text-headline text-balance">Ready when you are</h2>
          </div>
          <div className="space-y-6 lg:justify-self-end">
            <p className="max-w-md text-base leading-7 text-muted-foreground">
              See every upcoming flight, or jump to a booking you already made.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="brand" size="lg">
                <Link href="/flights">Browse flights</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/my-bookings">Manage booking</Link>
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
