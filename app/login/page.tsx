"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { AuthShell, PasswordInput, authInputClass } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const fd = new FormData(event.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Sign in failed.");
      window.dispatchEvent(new Event("jetour:auth"));
      toast.success("Welcome back.");
      router.replace(result.data?.role === "admin" ? "/admin" : "/my-bookings");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      imageSrc="/images/bg.jpg"
      imageAlt="Aircraft cabin view at dusk"
      badge="GLOBAL PASSENGER"
      quote="Every journey, mapped to the minute."
      subquote="Pick your cabin seat and board across 69 global hubs."
      caption="Jetour Airways — Direct departures across six continents."
      title="Sign in to Jetour"
      subtitle="Access your itineraries, check in online, and keep your boarding passes in one place."
      footer={
        <>
          <p className="text-xs text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-medium text-foreground transition-colors hover:text-brand-ink"
            >
              Sign up
            </Link>
          </p>
          <p className="text-[0.6875rem] leading-relaxed text-muted-foreground/80">
            For your security, we send an email alert each time a new sign-in is detected.
          </p>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-xs font-medium text-muted-foreground">
            Email address <span className="text-brand-ink">*</span>
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="e.g. passenger@example.com"
            required
            className={authInputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="block text-xs font-medium text-muted-foreground">
            Password <span className="text-brand-ink">*</span>
          </label>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            invalid={Boolean(error)}
            describedBy={error ? "login-error" : undefined}
          />
        </div>

        {error ? (
          <p id="login-error" role="alert" className="text-xs font-medium text-danger-ink">
            {error}
          </p>
        ) : null}

        <Button type="submit" variant="brand" className="mt-2 h-11 w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}
