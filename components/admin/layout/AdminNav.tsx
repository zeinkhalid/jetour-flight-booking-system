"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, LayoutDashboard, Route, Users } from "lucide-react";

import { cn } from "@/lib/utils";

const LINKS = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Flights", href: "/admin/flights", icon: Route },
  { label: "Bookings", href: "/admin/bookings", icon: CalendarCheck },
  { label: "Users & Staff", href: "/admin/users", icon: Users },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Admin"
      className="-mx-1 flex gap-1 overflow-x-auto lg:mx-0 lg:flex-col lg:overflow-visible"
    >
      {LINKS.map(({ label, href, icon: Icon }) => {
        const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              active &&
                "bg-muted text-foreground ring-1 ring-border before:absolute before:inset-y-2 before:-left-1 before:hidden before:w-0.5 before:rounded-full before:bg-brand-ink lg:before:block"
            )}
          >
            <Icon className={cn("size-4", active && "text-brand-ink")} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
