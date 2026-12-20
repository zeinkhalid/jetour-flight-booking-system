"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";

type AuthShellProps = {
  imageSrc: string;
  imageAlt: string;
  badge: string;
  quote: string;
  subquote: string;
  caption: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** True on standalone portals without the public navbar (e.g. /admin/login). */
  standalone?: boolean;
};

/**
 * Framed architectural split-screen authentication layout.
 * Left: inset full-bleed photography with quiet editorial typography.
 * Right: spacious matte form column aligned with Jetour's dark & light themes.
 */
export function AuthShell({
  imageSrc,
  imageAlt,
  badge,
  quote,
  subquote,
  caption,
  title,
  subtitle,
  children,
  footer,
  standalone = false,
}: AuthShellProps) {
  return (
    <main
      className={cn(
        "flex min-h-dvh items-center justify-center bg-surface px-4 py-6 sm:px-6 lg:h-dvh lg:overflow-hidden",
        !standalone && "pt-20 pb-6 lg:pt-20 lg:pb-4"
      )}
    >
      <div className="grid w-full max-w-[64rem] overflow-hidden rounded-2xl border border-border bg-card shadow-pop lg:h-[min(38rem,calc(100dvh-6.5rem))] lg:grid-cols-[1.02fr_1fr]">
        {/* Left: inset framed editorial photo */}
        <div className="p-2.5 lg:h-full lg:p-3">
          <div className="relative flex h-40 w-full flex-col justify-between overflow-hidden rounded-xl bg-[#09090b] text-[#f5f5f3] sm:h-48 lg:h-full">
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-b from-[#09090b]/50 via-[#09090b]/20 to-[#09090b]/85"
            />

            <div className="relative z-10 flex items-center justify-between p-5 sm:p-6">
              <Link
                href="/"
                className="text-base font-semibold tracking-[-0.04em] text-white transition-opacity hover:opacity-80"
              >
                Jetour
              </Link>
              <span
                className="rounded-md bg-black/45 px-2.5 py-1 text-[0.625rem] uppercase tracking-[0.22em] text-[#d4b078] backdrop-blur-xs"
                style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
              >
                {badge}
              </span>
            </div>

            <div className="relative z-10 px-6 pb-6 text-center sm:px-8 sm:pb-7">
              <p className="text-base font-medium leading-snug tracking-[-0.015em] text-white sm:text-lg lg:text-[1.1rem]">
                {quote}
                <span className="mt-1 block font-normal text-white/85">{subquote}</span>
              </p>
              <p className="mt-2.5 text-xs tracking-wide text-white/60">{caption}</p>
            </div>
          </div>
        </div>

        {/* Right: generous form canvas */}
        <div className="flex flex-col justify-center px-6 py-6 sm:px-10 sm:py-8 lg:overflow-y-auto lg:px-12 lg:py-8">
          <div className="mx-auto w-full max-w-[26rem]">
            <header className="mb-5">
              <h1 className="text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-[1.65rem]">
                {title}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            </header>

            {children}

            {footer ? (
              <div className="mt-5 space-y-2.5 text-center">{footer}</div>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

/** Input with built-in show/hide visibility toggle for password fields. */
export function PasswordInput({
  id,
  name,
  autoComplete,
  placeholder,
  required,
  invalid,
  describedBy,
}: {
  id: string;
  name: string;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required={required}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(
          "h-10 w-full min-w-0 rounded-lg border border-input bg-surface px-3.5 pr-10 text-base text-foreground shadow-xs transition-colors outline-none placeholder:text-muted-foreground/70 focus-visible:border-brand-ink focus-visible:ring-3 focus-visible:ring-brand-ink/20 md:text-sm",
          invalid && "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
        )}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  );
}

export const authInputClass =
  "h-10 w-full min-w-0 rounded-lg border border-input bg-surface px-3.5 text-base text-foreground shadow-xs transition-colors outline-none placeholder:text-muted-foreground/70 focus-visible:border-brand-ink focus-visible:ring-3 focus-visible:ring-brand-ink/20 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm";
