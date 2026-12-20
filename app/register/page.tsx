"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { AuthShell, PasswordInput, authInputClass } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";

export default function RegisterPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setFields({});

    const fd = new FormData(event.currentTarget);
    const fullName = String(fd.get("fullName") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    const phone = String(fd.get("phone") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    const confirmPassword = String(fd.get("confirmPassword") ?? "");

    if (password !== confirmPassword) {
      setFields({ confirmPassword: "Passwords do not match" });
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const result = await res.json();
      if (!res.ok) {
        const list = result?.details?.fields as { path: string; message: string }[] | undefined;
        if (list?.length) {
          const map: Record<string, string> = {};
          for (const f of list) map[f.path] ||= f.message;
          setFields(map);
        } else {
          setError(result.message || "Could not create account.");
        }
        return;
      }
      window.dispatchEvent(new Event("jetour:auth"));
      toast.success("Account created.");
      router.replace("/my-bookings");
      router.refresh();
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      imageSrc="/images/singapore.jpg"
      imageAlt="Modern architectural skyline"
      badge="PASSENGER MEMBERSHIP"
      quote="Chart your next route, effortlessly."
      subquote="Join travelers flying direct with transparent fares and live seat maps."
      caption="Jetour Airways — Precision booking, built for modern air travel."
      title="Create your account"
      subtitle="Save your traveler profile, track reservations automatically, and check in with one click."
      footer={
        <>
          <p className="text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-foreground transition-colors hover:text-brand-ink"
            >
              Sign in
            </Link>
          </p>
          <p className="text-[0.6875rem] leading-relaxed text-muted-foreground/80">
            By creating an account, you agree to Jetour&apos;s carriage guidelines and privacy practices.
          </p>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="reg-name" className="block text-xs font-medium text-muted-foreground">
            Full name <span className="text-brand-ink">*</span>
          </label>
          <input
            id="reg-name"
            name="fullName"
            autoComplete="name"
            placeholder="e.g. Juan Dela Cruz"
            required
            aria-invalid={fields.fullName ? true : undefined}
            className={authInputClass}
          />
          {fields.fullName ? <p role="alert" className="text-xs text-danger-ink">{fields.fullName}</p> : null}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-medium text-muted-foreground">
              Email address <span className="text-brand-ink">*</span>
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              aria-invalid={fields.email ? true : undefined}
              className={authInputClass}
            />
            {fields.email ? <p role="alert" className="text-xs text-danger-ink">{fields.email}</p> : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-phone" className="block text-xs font-medium text-muted-foreground">
              Mobile number
            </label>
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+63 917 123 4567"
              aria-invalid={fields.phone ? true : undefined}
              className={authInputClass}
            />
            {fields.phone ? <p role="alert" className="text-xs text-danger-ink">{fields.phone}</p> : null}
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-xs font-medium text-muted-foreground">
              Password <span className="text-brand-ink">*</span>
            </label>
            <PasswordInput
              id="reg-password"
              name="password"
              autoComplete="new-password"
              placeholder="••••••••"
              required
              invalid={Boolean(fields.password)}
            />
            {fields.password ? <p role="alert" className="text-xs text-danger-ink">{fields.password}</p> : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-muted-foreground">
              Confirm password <span className="text-brand-ink">*</span>
            </label>
            <PasswordInput
              id="reg-confirm"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="••••••••"
              required
              invalid={Boolean(fields.confirmPassword)}
            />
            {fields.confirmPassword ? (
              <p role="alert" className="text-xs text-danger-ink">{fields.confirmPassword}</p>
            ) : null}
          </div>
        </div>

        <p className="text-[0.6875rem] text-muted-foreground">
          Password must be at least 8 characters. We&apos;ll send a welcome confirmation to your inbox.
        </p>

        {error ? (
          <p role="alert" className="text-xs font-medium text-danger-ink">
            {error}
          </p>
        ) : null}

        <Button type="submit" variant="brand" className="mt-1 h-11 w-full" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
