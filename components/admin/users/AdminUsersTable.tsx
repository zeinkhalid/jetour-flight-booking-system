"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";

import { adminRequest } from "@/components/admin/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminUser } from "@/lib/admin/stats";

function formatShort(iso: string | null): string {
  if (!iso) return "Never";
  try {
    return new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

export default function AdminUsersTable({
  users,
  currentUserId,
}: {
  users: AdminUser[];
  currentUserId?: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, setPending] = useState<{ user: AdminUser; nextRole: "admin" | "passenger" } | null>(null);

  async function applyRole(user: AdminUser, nextRole: "admin" | "passenger") {
    setBusyId(user._id);
    const res = await adminRequest(`/api/admin/users/${encodeURIComponent(user._id)}`, "PATCH", {
      role: nextRole,
    });
    setBusyId(null);
    setPending(null);
    if (res.ok) {
      toast.success(
        nextRole === "admin"
          ? `${user.fullName} is now an Operations Admin.`
          : `Revoked admin access for ${user.fullName}.`
      );
      router.refresh();
    } else if (res.status === 401) {
      router.replace("/admin/login");
    } else {
      toast.error(res.message);
    }
  }

  if (users.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
        No accounts match this filter yet.
      </p>
    );
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
        <Table className="min-w-[56rem]">
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Trips</TableHead>
              <TableHead>Last sign-in</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Access control</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const isSelf = currentUserId === u._id;
              const isAdmin = u.role === "admin";
              const busy = busyId === u._id;

              return (
                <TableRow key={u._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-xs font-semibold uppercase"
                      >
                        {u.fullName.trim().charAt(0) || "?"}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium">
                          {u.fullName}
                          {isSelf ? (
                            <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span>
                          ) : null}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {u.email}
                          {u.phone ? ` · ${u.phone}` : ""}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {isAdmin ? (
                      <Badge variant="info" className="gap-1">
                        <ShieldCheck className="size-3" aria-hidden />
                        Admin
                      </Badge>
                    ) : (
                      <Badge variant="neutral">Passenger</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{u.bookingCount}</TableCell>
                  <TableCell className="text-sm text-muted-foreground tabular-nums">
                    {formatShort(u.lastLoginAt)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground tabular-nums">
                    {formatShort(u.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    {isAdmin ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy || isSelf}
                        title={isSelf ? "You cannot revoke your own admin role" : undefined}
                        onClick={() => setPending({ user: u, nextRole: "passenger" })}
                      >
                        <ShieldOff className="size-3.5" aria-hidden />
                        Revoke admin
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => setPending({ user: u, nextRole: "admin" })}
                      >
                        <ShieldCheck className="size-3.5" aria-hidden />
                        Make admin
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pending?.nextRole === "admin" ? "Grant Operations Admin role?" : "Revoke Admin role?"}
            </DialogTitle>
            <DialogDescription>
              {pending?.nextRole === "admin"
                ? `${pending.user.fullName} (${pending.user.email}) will gain full access to flights, bookings, CSV manifests, and staff management on /admin.`
                : pending
                  ? `${pending.user.fullName} (${pending.user.email}) will be downgraded to a standard passenger account and lose access to /admin.`
                  : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant={pending?.nextRole === "admin" ? "brand" : "destructive"}
              disabled={busyId !== null}
              onClick={() => pending && applyRole(pending.user, pending.nextRole)}
            >
              {pending?.nextRole === "admin" ? "Grant admin access" : "Revoke admin access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
