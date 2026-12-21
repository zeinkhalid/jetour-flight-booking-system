import Link from "next/link";
import { connection } from "next/server";
import { UserPlus } from "lucide-react";

import AdminShell from "@/components/admin/layout/AdminShell";
import AdminUsersTable from "@/components/admin/users/AdminUsersTable";
import CreateStaffDialog from "@/components/admin/users/CreateStaffDialog";
import { Button } from "@/components/ui/button";
import { getAdminUsers } from "@/lib/admin/stats";
import { assertAdminPage, getSessionUser } from "@/lib/auth/admin";
import { cn } from "@/lib/utils";

const FILTERS = [
  { key: "all", label: "All accounts" },
  { key: "admin", label: "Admins" },
  { key: "passenger", label: "Passengers" },
] as const;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  await connection();
  await assertAdminPage();
  const [{ role }, session] = await Promise.all([searchParams, getSessionUser()]);
  const active = FILTERS.find((f) => f.key === role)?.key ?? "all";
  const users = await getAdminUsers(active === "all" ? undefined : active);

  return (
    <AdminShell
      title="Users & Staff"
      description="Manage passenger accounts and role-based Operations Admin access. Public signup always creates passenger accounts."
      actions={
        <CreateStaffDialog>
          <Button variant="brand" size="sm">
            <UserPlus aria-hidden />
            Add staff
          </Button>
        </CreateStaffDialog>
      }
    >
      <nav aria-label="Filter by role" className="mb-5 flex w-fit gap-1 rounded-lg bg-muted p-1">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "all" ? "/admin/users" : `/admin/users?role=${f.key}`}
            aria-current={active === f.key ? "true" : undefined}
            className={cn(
              "rounded-md px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors",
              active === f.key && "bg-card text-foreground shadow-xs"
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      <AdminUsersTable users={users} currentUserId={session?.uid} />
    </AdminShell>
  );
}
