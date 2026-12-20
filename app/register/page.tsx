"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setFields({});
    const fd = new FormData(event.currentTarget);
    const payload = {
      fullName: String(fd.get("fullName") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      password: String(fd.get("password") ?? ""),
    };
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 pb-16 pt-24">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <p className="text-eyebrow text-brand-ink">Jetour Account</p>
          <h1 className="text-headline mt-2">Create account</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Save your passenger profile, track all reservations, and check in with one click.
          </p>
        </div>

        <Card>
          <CardContent className="pt-2">
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="reg-name">Full name</Label>
                <Input
                  id="reg-name"
                  name="fullName"
                  autoComplete="name"
                  placeholder="As shown on passport or ID"
                  required
                  aria-invalid={fields.fullName ? true : undefined}
                />
                {fields.fullName ? <p role="alert" className="text-sm text-danger-ink">{fields.fullName}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Email</Label>
                <Input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  aria-invalid={fields.email ? true : undefined}
                />
                {fields.email ? <p role="alert" className="text-sm text-danger-ink">{fields.email}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-phone">Mobile number (optional)</Label>
                <Input
                  id="reg-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+63 917 123 4567"
                  aria-invalid={fields.phone ? true : undefined}
                />
                {fields.phone ? <p role="alert" className="text-sm text-danger-ink">{fields.phone}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-password">Password</Label>
                <Input
                  id="reg-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  required
                  aria-invalid={fields.password ? true : undefined}
                />
                {fields.password ? <p role="alert" className="text-sm text-danger-ink">{fields.password}</p> : null}
              </div>
              {error ? (
                <p role="alert" className="text-sm text-danger-ink">
                  {error}
                </p>
              ) : null}
              <Button type="submit" variant="brand" size="lg" disabled={busy} className="w-full">
                {busy ? "Creating account…" : "Create account"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
