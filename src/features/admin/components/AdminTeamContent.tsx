"use client";

import { useMemo, useState } from "react";
import { Mail, Plus, Shield, ShieldOff, Trash2 } from "lucide-react";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { DataTable } from "@/components/tables/DataTable";
import { DataTablePagination } from "@/components/tables/DataTablePagination";
import { DataTableToolbar } from "@/components/tables/DataTableToolbar";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/shared/Skeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { useAppSelector } from "@/redux/hooks";
import {
  useAdminAccounts,
  useCreateAdminAccount,
  useDeleteAdminAccount,
  useSendAdminResetEmail,
  useSetAdminBlocked,
} from "../hooks/useAdmin";
import { AdminTeamForm } from "./AdminTeamForm";
import type { AdminAccount, CreateAdminInput } from "../types";
import type { DataTableColumn } from "@/components/tables/DataTable";
import { formatDate } from "@/utils/formatDate";

/** Owner-only gate. Ordinary admins never render the manager. */
export function AdminTeamContent() {
  const isSuperAdmin = useAppSelector(
    (state) => state.auth.user?.isSuperAdmin === true,
  );

  if (!isSuperAdmin) {
    return (
      <AdminPageShell title="Admins" description="Manage admin accounts.">
        <EmptyState
          title="Access restricted"
          description="Only the owner account can manage admin accounts."
        />
      </AdminPageShell>
    );
  }

  return <AdminTeamManager />;
}

function AdminTeamManager() {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const currentUserId = useAppSelector((state) => state.auth.user?.id);
  const { data, isLoading, isError, error } = useAdminAccounts(page, pageSize);
  const create = useCreateAdminAccount();
  const remove = useDeleteAdminAccount();
  const setBlocked = useSetAdminBlocked();
  const sendReset = useSendAdminResetEmail();

  const filtered = useMemo(() => {
    const list = data?.data ?? [];
    if (!search) return list;
    const term = search.toLowerCase();
    return list.filter(
      (admin) =>
        admin.name.toLowerCase().includes(term) ||
        admin.email.toLowerCase().includes(term),
    );
  }, [data, search]);

  const total = data?.total ?? 0;

  const columns: DataTableColumn<AdminAccount>[] = [
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "email", header: "Email", render: (row) => row.email },
    {
      key: "role",
      header: "Role",
      render: (row) =>
        row.isSuperAdmin ? (
          <Badge variant="default">Super admin</Badge>
        ) : (
          <Badge variant="outline">Admin</Badge>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) =>
        row.blocked ? (
          <Badge variant="destructive">Blocked</Badge>
        ) : (
          <Badge variant="default">Active</Badge>
        ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => {
        const isSelf = row.id === currentUserId;
        return (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => sendReset.mutate(row.id)}
              disabled={sendReset.isPending}
              aria-label="Send password reset email"
              title="Send password reset email"
            >
              <Mail className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() =>
                setBlocked.mutate({ id: row.id, blocked: !row.blocked })
              }
              disabled={isSelf || setBlocked.isPending}
              aria-label={row.blocked ? "Unblock" : "Block"}
              title={row.blocked ? "Unblock" : "Block"}
            >
              {row.blocked ? (
                <Shield className="size-4" />
              ) : (
                <ShieldOff className="text-destructive size-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setDeleteId(row.id)}
              disabled={isSelf}
              aria-label="Delete"
              title={isSelf ? "You cannot delete your own account" : "Delete"}
            >
              <Trash2 className="text-destructive size-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  const handleCreate = (input: CreateAdminInput) => {
    create.mutate(input, { onSuccess: () => setCreateOpen(false) });
  };

  const handleDelete = () => {
    if (deleteId) {
      remove.mutate(deleteId, { onSuccess: () => setDeleteId(null) });
    }
  };

  return (
    <AdminPageShell
      title="Admins"
      description="Create and manage admin accounts. Owner access only."
    >
      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search admins..."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            Add admin
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : isError ? (
        <EmptyState
          title="Failed to load admins"
          description={error?.message ?? "Something went wrong."}
          action={
            <Button onClick={() => window.location.reload()}>Try again</Button>
          }
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={filtered}
            getRowId={(row) => row.id}
            emptyMessage="No admin accounts found."
          />
          <DataTablePagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            className="mt-4"
          />
        </>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add admin</DialogTitle>
            <DialogDescription>
              Create an admin account. Share the temporary password securely;
              they can change it after signing in.
            </DialogDescription>
          </DialogHeader>
          <AdminTeamForm onSubmit={handleCreate} loading={create.isPending} />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete admin account?"
        description="This admin will lose access immediately. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onConfirm={handleDelete}
      />
    </AdminPageShell>
  );
}
