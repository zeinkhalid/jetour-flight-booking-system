"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminLoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(event.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(email ? { email, password } : { password }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Sign in failed.");
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign in failed.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl border border-border bg-card shadow-xs">
            <ShieldCheck className="size-5 text-brand-ink" aria-hidden />
          </div>
          <p
            className="text-[0.6875rem] uppercase tracking-[0.22em] text-brand-ink"
            style={{ fontFamily: 'var(--font-board), "Courier New", monospace' }}
          >
            Jetour Operations
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Staff portal sign in</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Restricted to authorized airline personnel.
          </p>
        </div>

        <Card>
          <CardHeader className="sr-only">
            <h2>Staff credentials</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">Staff email (optional for access key)</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="ops@jetour.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password or access key</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "password-error" : undefined}
                />
                {error ? (
                  <p id="password-error" role="alert" className="text-sm text-danger-ink">
                    {error}
                  </p>
                ) : null}
              </div>
              <Button type="submit" variant="brand" disabled={busy} className="w-full">
                {busy ? "Verifying…" : "Sign in to Operations"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Passenger looking for your flight?{" "}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            Passenger sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
