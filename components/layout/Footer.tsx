import Link from "next/link";

import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/button";
import { CREATOR } from "@/lib/site";

const SOCIAL = [
  { label: "Instagram", href: "https://www.instagram.com/zeintzaeyves/" },
  { label: "Facebook", href: "https://www.facebook.com/zeintzaeyves" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/zeinkhalid/" },
];

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { label: "Flights", href: "/flights" },
      { label: "Destinations", href: "/#destinations" },
      { label: "Cabins", href: "/#cabins" },
      { label: "FAQ", href: "/#faq" },
      { label: "How it's built", href: "/how-its-built" },
    ],
  },
  {
    title: "Your account",
    links: [
      { label: "Manage booking", href: "/my-bookings" },
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/register" },
    ],
  },
];

const linkClass =
  "text-foreground/70 transition-colors hover:text-foreground";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-surface text-foreground">
      <Container className="relative z-10 pt-14 sm:pt-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div className="max-w-sm">
            <Link
              href="/"
              aria-label="Jetour home"
              className="inline-block rounded-md text-2xl font-semibold leading-none tracking-[-0.04em]"
            >
              Jetour
            </Link>
            <p className="mt-4 text-sm leading-6 text-foreground/65">
              Search flights, compare fares and reserve in a few steps. No account needed.
            </p>
            <Button asChild variant="brand" size="sm" className="mt-6">
              <Link href="/flights">Book a flight</Link>
            </Button>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3"
          >
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h2 className="text-eyebrow text-foreground/50">{col.title}</h2>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={linkClass}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h2 className="text-eyebrow text-foreground/50">Follow</h2>
              <ul className="mt-4 space-y-3">
                {SOCIAL.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Jetour Airways · Engineered by {CREATOR.name}.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/how-its-built" className="transition-colors hover:text-foreground">
              Architecture
            </Link>
            <a href={CREATOR.github} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground">
              GitHub
            </a>
            <a href={CREATOR.linkedin} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground">
              LinkedIn
            </a>
          </div>
        </div>
      </Container>

      {/* Oversized wordmark, cropped by the bottom edge and faded out. */}
      <div
        aria-hidden
        className="pointer-events-none relative -mb-[0.1em] mt-4 select-none text-center text-[clamp(5rem,23vw,20rem)] font-semibold leading-[0.8] tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_color-mix(in_oklch,var(--foreground)_18%,transparent)] [mask-image:linear-gradient(to_bottom,black_35%,transparent_100%)]"
      >
        Jetour
      </div>
    </footer>
  );
}
