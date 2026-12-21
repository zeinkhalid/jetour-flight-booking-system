"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Moon, ShieldCheck, Sun, User } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/layout/Container";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: "passenger" | "admin";
};

/** Hydration-safe dark/light mode toggle (CSS switches icons with zero layout shift). */
export function ThemeToggle({ className, labeled = false }: { className?: string; labeled?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      type="button"
      variant="ghost"
      size={labeled ? "sm" : "icon-sm"}
      aria-label="Toggle color theme"
      title="Switch between dark and light mode"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className={cn("text-muted-foreground hover:text-foreground", className)}
    >
      <Sun aria-hidden className="hidden size-4 dark:block" />
      <Moon aria-hidden className="block size-4 dark:hidden" />
      {labeled ? (
        <>
          <span className="hidden dark:inline">Light mode</span>
          <span className="inline dark:hidden">Dark mode</span>
        </>
      ) : null}
    </Button>
  );
}

type NavLink = {
  href: string;
  label: string;
  hint: string;
  /** Hidden in the bar below lg (always present in the mobile menu). */
  wide?: boolean;
};

// Explore: where you go. Account: what you do with a booking you already have.
const EXPLORE: NavLink[] = [
  { href: "/flights", label: "Flights", hint: "Search and compare every departure" },
  { href: "/#destinations", label: "Destinations", hint: "Where Jetour flies, with fares from" },
  { href: "/#cabins", label: "Cabins", hint: "Economy, Premium Economy and Business", wide: true },
  { href: "/#faq", label: "FAQ", hint: "Payments, changes and cancellations", wide: true },
];
const ACCOUNT: NavLink[] = [
  { href: "/my-bookings", label: "Manage booking", hint: "Look up, check in, or cancel a trip" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const loadUser = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (active) setUser(j?.data?.user ?? null);
        })
        .catch(() => undefined);
    };
    loadUser();
    window.addEventListener("jetour:auth", loadUser);
    return () => {
      active = false;
      window.removeEventListener("jetour:auth", loadUser);
    };
  }, [pathname]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    window.dispatchEvent(new Event("jetour:auth"));
    toast.success("Signed out.");
    router.refresh();
  }

  // The admin console has its own chrome.
  if (pathname.startsWith("/admin")) return null;

  const isActive = (href: string) =>
    !href.includes("#") && (pathname === href || pathname.startsWith(`${href}/`));

  // Full-height links so the active/hover underline sits on the bar's bottom edge.
  const barLink = (l: NavLink, muted = false) => (
    <Link
      key={l.href}
      href={l.href}
      aria-current={isActive(l.href) ? "page" : undefined}
      className={cn(
        "relative flex h-full items-center px-3.5 text-sm font-medium transition-colors hover:text-foreground",
        "after:absolute after:inset-x-3.5 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-brand after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:after:scale-x-100",
        isActive(l.href) ? "text-foreground" : muted ? "text-muted-foreground/80" : "text-muted-foreground",
        l.wide && "hidden lg:flex"
      )}
    >
      {l.label}
    </Link>
  );

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200",
        scrolled
          ? "border-border bg-background/90 shadow-xs"
          : "border-border/70 bg-background/75"
      )}
    >
      <Container className="flex h-16 items-center">
        <Link
          href="/"
          aria-label="Jetour home"
          className="rounded-md text-xl font-semibold leading-none tracking-[-0.04em] transition-opacity hover:opacity-80"
        >
          Jetour
        </Link>

        <span aria-hidden className="mx-6 hidden h-4 w-px bg-border md:block" />

        <nav aria-label="Main" className="hidden h-full md:flex">
          {EXPLORE.map((l) => barLink(l))}
        </nav>

        <div className="ml-auto flex h-full items-center gap-1.5">
          <nav aria-label="Account" className="hidden h-full md:flex">
            {ACCOUNT.map((l) => barLink(l, true))}
          </nav>
          <ThemeToggle />
          {user ? (
            <div className="hidden items-center gap-1.5 md:flex">
              {user.role === "admin" ? (
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin">
                    <ShieldCheck aria-hidden className="size-3.5 text-brand-ink" />
                    Ops
                  </Link>
                </Button>
              ) : null}
              <Button asChild variant="ghost" size="sm">
                <Link href="/my-bookings">
                  <User aria-hidden className="size-3.5" />
                  {user.fullName.split(" ")[0]}
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut aria-hidden className="size-4" />
              </Button>
            </div>
          ) : (
            <Button asChild variant="outline" size="sm" className="hidden md:inline-flex">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
          <Button asChild variant="brand" size="sm" className="hidden md:inline-flex">
            <Link href="/flights">Book a flight</Link>
          </Button>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="md:hidden" aria-label="Open menu">
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[min(20rem,90vw)] gap-0">
              <div className="space-y-1 border-b border-border px-6 pb-4 pt-6 pr-12">
                <SheetTitle className="text-2xl font-semibold leading-none tracking-[-0.04em]">
                  Jetour
                </SheetTitle>
                <p className="text-sm text-muted-foreground">
                  {user ? `Signed in as ${user.fullName}` : "Global Airline Booking"}
                </p>
              </div>
              <nav aria-label="Mobile" className="flex flex-1 flex-col overflow-y-auto px-4 pb-6 pt-3">
                {[
                  ["Explore", EXPLORE],
                  ["Your booking", ACCOUNT],
                ].map(([title, links]) => (
                  <div key={title as string} className="mt-3 first:mt-0">
                    <p className="text-eyebrow px-3 pb-1 pt-2 text-muted-foreground">
                      {title as string}
                    </p>
                    {(links as NavLink[]).map((l) => (
                      <SheetClose asChild key={l.href}>
                        <Link
                          href={l.href}
                          aria-current={isActive(l.href) ? "page" : undefined}
                          className={cn(
                            "block rounded-lg px-3 py-2.5 transition-colors hover:bg-muted",
                            isActive(l.href) && "bg-muted"
                          )}
                        >
                          <span className="block text-base font-medium text-foreground">
                            {l.label}
                          </span>
                          <span className="mt-0.5 block text-sm text-muted-foreground">
                            {l.hint}
                          </span>
                        </Link>
                      </SheetClose>
                    ))}
                  </div>
                ))}
                <div className="mt-4 space-y-2 border-t border-border pt-4">
                  <ThemeToggle labeled className="w-full justify-start" />
                  {user ? (
                    <>
                      {user.role === "admin" ? (
                        <SheetClose asChild>
                          <Button asChild variant="outline" size="sm" className="w-full justify-start">
                            <Link href="/admin">
                              <ShieldCheck aria-hidden className="size-4 text-brand-ink" />
                              Operations Console
                            </Link>
                          </Button>
                        </SheetClose>
                      ) : null}
                      <SheetClose asChild>
                        <Button type="button" variant="ghost" size="sm" onClick={signOut} className="w-full justify-start">
                          <LogOut aria-hidden className="size-4" />
                          Sign out
                        </Button>
                      </SheetClose>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <SheetClose asChild>
                        <Button asChild variant="outline" size="sm">
                          <Link href="/login">Sign in</Link>
                        </Button>
                      </SheetClose>
                      <SheetClose asChild>
                        <Button asChild variant="secondary" size="sm">
                          <Link href="/register">Register</Link>
                        </Button>
                      </SheetClose>
                    </div>
                  )}
                </div>
                <SheetClose asChild>
                  <Button asChild variant="brand" size="lg" className="mt-4">
                    <Link href="/flights">Book a flight</Link>
                  </Button>
                </SheetClose>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  );
}
