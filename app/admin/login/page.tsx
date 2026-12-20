"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { AuthShell, PasswordInput, authInputClass } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";

export default function AdminLoginPage() {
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
    <AuthShell
      standalone
      imageSrc="/images/tokyo.jpg"
      imageAlt="Tokyo night skyline"
      badge="OPERATIONS CONSOLE"
      quote="Flight dispatch & passenger control."
      subquote="Authorized personnel access for schedules, manifests, and seat inventory."
      caption="Jetour Operations — Protected by role-based access control."
      title="Staff portal sign in"
      subtitle="Sign in with your Jetour staff account or server access key."
      footer={
        <p className="text-xs text-muted-foreground">
          Passenger looking for your flight?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground transition-colors hover:text-brand-ink"
          >
            Passenger sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-xs font-medium text-muted-foreground">
            Staff email <span className="font-normal opacity-75">(optional for access key)</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="ops@jetour.com"
            className={authInputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-xs font-medium text-muted-foreground">
            Password or access key <span className="text-brand-ink">*</span>
          </label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter password or access key"
            required
            invalid={Boolean(error)}
            describedBy={error ? "password-error" : undefined}
          />
          {error ? (
            <p id="password-error" role="alert" className="text-xs font-medium text-danger-ink">
              {error}
            </p>
          ) : null}
        </div>

        <Button type="submit" variant="brand" className="mt-2 h-11 w-full" disabled={busy}>
          {busy ? "Verifying…" : "Sign in to Operations"}
        </Button>
      </form>
    </AuthShell>
  );
}
