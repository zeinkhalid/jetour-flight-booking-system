"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { adminRequest } from "@/components/admin/api";
import { PasswordInput } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

/** Admin modal to provision a new staff admin (or passenger) account directly in MongoDB. */
export default function CreateStaffDialog({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fd = new FormData(event.currentTarget);
    const payload = {
      fullName: String(fd.get("fullName") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      password: String(fd.get("password") ?? ""),
      role: String(fd.get("role") ?? "admin"),
    };

    setBusy(true);
    setErrors({});
    setFormError(null);
    const result = await adminRequest("/api/admin/users", "POST", payload);
    setBusy(false);

    if (result.ok) {
      toast.success(result.message);
      setOpen(false);
      router.refresh();
      return;
    }
    if (result.status === 401) {
      router.replace("/admin/login");
      return;
    }
    if (result.fields.length) {
      const found: Record<string, string> = {};
      for (const f of result.fields) found[f.path] ||= f.message;
      setErrors(found);
    } else {
      setFormError(result.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Provision staff account</DialogTitle>
          <DialogDescription>
            Create an internal operations admin or passenger account. Passwords are stored with scrypt hashing.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError ? (
            <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-danger-ink">
              {formError}
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="staff-name">Full name</Label>
            <Input
              id="staff-name"
              name="fullName"
              placeholder="e.g. Elena Reyes"
              aria-invalid={errors.fullName ? true : undefined}
              required
            />
            {errors.fullName ? <p role="alert" className="text-xs text-danger-ink">{errors.fullName}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="staff-email">Email</Label>
            <Input
              id="staff-email"
              name="email"
              type="email"
              placeholder="ops@jetour.com"
              aria-invalid={errors.email ? true : undefined}
              required
            />
            {errors.email ? <p role="alert" className="text-xs text-danger-ink">{errors.email}</p> : null}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="staff-phone">Mobile (optional)</Label>
              <Input
                id="staff-phone"
                name="phone"
                type="tel"
                placeholder="+63 917 123 4567"
                aria-invalid={errors.phone ? true : undefined}
              />
              {errors.phone ? <p role="alert" className="text-xs text-danger-ink">{errors.phone}</p> : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="staff-role">Role</Label>
              <NativeSelect id="staff-role" name="role" defaultValue="admin">
                <option value="admin">Admin (Operations)</option>
                <option value="passenger">Passenger</option>
              </NativeSelect>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="staff-password">Initial password</Label>
            <PasswordInput
              id="staff-password"
              name="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              required
              invalid={Boolean(errors.password)}
            />
            {errors.password ? <p role="alert" className="text-xs text-danger-ink">{errors.password}</p> : null}
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" disabled={busy}>
              {busy ? "Creating…" : "Create account"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
