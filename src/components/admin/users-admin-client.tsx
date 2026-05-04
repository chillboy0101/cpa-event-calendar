"use client";

import { Edit, MailCheck, Plus, RotateCcw, Save, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import {
  createUserAction,
  deactivateUserAction,
  requestPasswordResetAction,
  restoreUserAction,
  updateUserAction,
} from "@/app/actions/events";
import { Button } from "@/components/ui/button";
import type { SessionUser, UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
};

export function UsersAdminClient({
  users,
  currentUser,
}: {
  users: ManagedUser[];
  currentUser: SessionUser;
}) {
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredUsers = users.filter((user) => {
    if (!normalizedSearchQuery) return true;

    return [user.name, user.email, roleLabel(user.role), user.isActive ? "active" : "inactive"].some((value) =>
      value.toLowerCase().includes(normalizedSearchQuery),
    );
  });
  const accountCountLabel = normalizedSearchQuery ? `${filteredUsers.length} of ${users.length} accounts` : `${users.length} accounts`;

  return (
    <section className="rounded-lg border border-border bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-950">Users</h1>
          <p className="text-sm text-slate-500">{accountCountLabel}</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row md:w-auto md:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              aria-label="Search users"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search users"
              className="h-10 w-full rounded-md border border-border bg-white pl-9 pr-3 text-sm outline-none focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <Button className="h-10 w-full sm:w-auto" onClick={() => setIsAddingUser(true)}>
            <Plus size={16} aria-hidden="true" />
            Add User
          </Button>
        </div>
      </div>

      <div className="hidden lg:block p-4">
        <table className="w-full table-fixed border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="w-[19%] border-b border-border px-3 py-3">Name</th>
              <th className="w-[25%] border-b border-border px-3 py-3">Email</th>
              <th className="w-[15%] border-b border-border px-3 py-3">Role</th>
              <th className="w-[13%] border-b border-border px-3 py-3">Status</th>
              <th className="w-[28%] border-b border-border px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredUsers.map((user) => {
              const isCurrentUser = user.id === currentUser.id;
              const isEditing = editingUserId === user.id;
              const updateFormId = `update-user-desktop-${user.id}`;

              return (
                <tr key={`${user.id}-${isEditing ? "editing" : "viewing"}`} className={user.isActive ? "bg-white" : "bg-slate-50"}>
                  <td className="px-3 py-3 align-top">
                    <form id={updateFormId} action={updateUserAction} />
                    <input form={updateFormId} type="hidden" name="userId" value={user.id} />
                    <input
                      form={updateFormId}
                      name="name"
                      defaultValue={user.name}
                      aria-label={`${user.name} name`}
                      className="h-10 w-full rounded-md border border-border px-3 text-sm disabled:bg-slate-50 disabled:text-slate-700"
                      disabled={!isEditing}
                      required
                    />
                    {isCurrentUser ? <CurrentUserBadge /> : null}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <input
                      form={updateFormId}
                      name="email"
                      type="email"
                      defaultValue={user.email}
                      aria-label={`${user.name} email`}
                      className="h-10 w-full rounded-md border border-border px-3 text-sm disabled:bg-slate-50 disabled:text-slate-700"
                      disabled={!isEditing}
                      required
                    />
                  </td>
                  <td className="px-3 py-3 align-top">
                    <RoleField formId={updateFormId} user={user} isCurrentUser={isCurrentUser} isEditing={isEditing} />
                  </td>
                  <td className="px-3 py-3 align-top">
                    <UserStatus isActive={user.isActive} className="w-full" />
                  </td>
                  <td className="px-3 py-3 text-right align-top">
                    <UserActions
                      formId={updateFormId}
                      userId={user.id}
                      isActive={user.isActive}
                      isCurrentUser={isCurrentUser}
                      isEditing={isEditing}
                      onEdit={() => setEditingUserId(user.id)}
                      onSave={() => window.setTimeout(() => setEditingUserId(null), 0)}
                      onCancel={() => setEditingUserId(null)}
                    />
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-sm text-slate-500">
                  No users found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 p-4 lg:hidden">
        {filteredUsers.map((user) => {
          const isCurrentUser = user.id === currentUser.id;
          const isEditing = editingUserId === user.id;
          const updateFormId = `update-user-mobile-${user.id}`;

          return (
            <article key={user.id} className="rounded-lg border border-border bg-white p-3">
              <form id={updateFormId} action={updateUserAction} />
              <input form={updateFormId} type="hidden" name="userId" value={user.id} />

              {isEditing ? (
                <div data-testid={`user-mobile-edit-${user.id}`} className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    {isCurrentUser ? <CurrentUserBadge /> : <span />}
                    <UserStatus isActive={user.isActive} className="w-24 shrink-0" />
                  </div>
                  <label className="block space-y-1 text-sm font-medium text-slate-700">
                    <span>Name</span>
                    <input
                      form={updateFormId}
                      name="name"
                      defaultValue={user.name}
                      aria-label={`${user.name} mobile name`}
                      className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal"
                      required
                    />
                  </label>
                  <label className="block space-y-1 text-sm font-medium text-slate-700">
                    <span>Email</span>
                    <input
                      form={updateFormId}
                      name="email"
                      type="email"
                      defaultValue={user.email}
                      aria-label={`${user.name} mobile email`}
                      className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal"
                      required
                    />
                  </label>
                  <label className="block space-y-1 text-sm font-medium text-slate-700">
                    <span>Role</span>
                    <RoleField formId={updateFormId} user={user} isCurrentUser={isCurrentUser} isEditing={isEditing} />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <UserActions
                      formId={updateFormId}
                      userId={user.id}
                      isActive={user.isActive}
                      isCurrentUser={isCurrentUser}
                      isEditing={isEditing}
                      onEdit={() => setEditingUserId(user.id)}
                      onSave={() => window.setTimeout(() => setEditingUserId(null), 0)}
                      onCancel={() => setEditingUserId(null)}
                    />
                  </div>
                </div>
              ) : (
                <div data-testid={`user-mobile-summary-${user.id}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold text-slate-950">{user.name}</p>
                      <p className="mt-1 break-all text-sm text-slate-600">{user.email}</p>
                      {isCurrentUser ? <CurrentUserBadge /> : null}
                    </div>
                    <UserStatus isActive={user.isActive} className="w-24 shrink-0" />
                  </div>
                  <span className="mt-3 inline-flex rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                    {roleLabel(user.role)}
                  </span>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <UserActions
                      formId={updateFormId}
                      userId={user.id}
                      isActive={user.isActive}
                      isCurrentUser={isCurrentUser}
                      isEditing={isEditing}
                      onEdit={() => setEditingUserId(user.id)}
                      onSave={() => window.setTimeout(() => setEditingUserId(null), 0)}
                      onCancel={() => setEditingUserId(null)}
                    />
                  </div>
                </div>
              )}
            </article>
          );
        })}
        {filteredUsers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-8 text-center text-sm text-slate-500">
            No users found.
          </p>
        ) : null}
      </div>

      {isAddingUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-user-title"
            className="w-full max-w-lg rounded-lg border border-border bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">New User</p>
                <h2 id="add-user-title" className="mt-1 text-lg font-semibold text-slate-950">
                  Add User
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close user form"
                className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition hover:bg-surface-muted"
                onClick={() => setIsAddingUser(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form action={createUserAction} className="space-y-3 p-4">
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Full name</span>
                <input name="name" placeholder="Full name" className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal" required />
              </label>
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Email</span>
                <input name="email" type="email" placeholder="Email" className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal" required />
              </label>
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Role</span>
                <select name="role" defaultValue="staff" className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm font-normal">
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <p className="rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-sm leading-6 text-slate-700">
                A secure temporary password will be generated and emailed to the user.
              </p>
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button type="button" variant="secondary" onClick={() => setIsAddingUser(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Plus size={16} aria-hidden="true" />
                  Create User
                </Button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </section>
  );
}

function UserActions({
  formId,
  userId,
  isActive,
  isCurrentUser,
  isEditing,
  onEdit,
  onSave,
  onCancel,
}: {
  formId: string;
  userId: string;
  isActive: boolean;
  isCurrentUser: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const actionButtonClass =
    "h-9 min-w-0 justify-center px-2 text-[11px] leading-tight sm:h-10 sm:px-3 sm:text-sm lg:whitespace-nowrap";

  return (
    <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end lg:flex lg:w-full lg:flex-nowrap lg:justify-end">
      {isEditing ? (
        <>
          <Button form={formId} type="submit" variant="secondary" className={actionButtonClass} onClick={onSave}>
            <Save size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Save User</span>
            <span className="sm:hidden">Save</span>
          </Button>
          <Button type="button" variant="secondary" className={actionButtonClass} onClick={onCancel}>
            <X size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Cancel Edit</span>
            <span className="sm:hidden">Cancel</span>
          </Button>
        </>
      ) : (
        <Button type="button" variant="secondary" className={actionButtonClass} onClick={onEdit}>
          <Edit size={15} aria-hidden="true" />
          Edit
        </Button>
      )}
      <form action={requestPasswordResetAction} className="min-w-0">
        <input type="hidden" name="userId" value={userId} />
        <Button type="submit" variant="secondary" className={cn("w-full", actionButtonClass)}>
          <MailCheck size={15} aria-hidden="true" />
          <span className="hidden sm:inline">Send Reset Email</span>
          <span className="sm:hidden">Reset</span>
        </Button>
      </form>
      <UserAccessForm
        userId={userId}
        isActive={isActive}
        isCurrentUser={isCurrentUser}
        actionButtonClass={actionButtonClass}
      />
    </div>
  );
}

function RoleField({
  formId,
  user,
  isCurrentUser,
  isEditing,
}: {
  formId: string;
  user: ManagedUser;
  isCurrentUser: boolean;
  isEditing: boolean;
}) {
  if (isCurrentUser) {
    return (
      <>
        <input form={formId} type="hidden" name="role" value={user.role} />
        <input
          value={roleLabel(user.role)}
          aria-label={`${user.name} role`}
          className="h-10 w-full min-w-0 rounded-md border border-border bg-slate-50 px-3 pr-8 text-sm text-slate-500"
          disabled
          readOnly
        />
      </>
    );
  }

  return (
    <select
      form={formId}
      name="role"
      defaultValue={user.role}
      aria-label={`${user.name} role`}
      className="h-10 w-full min-w-0 rounded-md border border-border bg-white px-3 pr-8 text-sm disabled:bg-slate-50 disabled:text-slate-700"
      disabled={!isEditing}
    >
      <option value="staff">Staff</option>
      <option value="admin">Admin</option>
    </select>
  );
}

function UserAccessForm({
  userId,
  isActive,
  isCurrentUser,
  actionButtonClass,
}: {
  userId: string;
  isActive: boolean;
  isCurrentUser: boolean;
  actionButtonClass: string;
}) {
  if (isCurrentUser) {
    return (
      <div
        className={cn(
          "flex min-w-0 items-center justify-center rounded-md border border-border bg-surface-muted text-xs font-semibold text-slate-500",
          actionButtonClass,
        )}
      >
        Protected
      </div>
    );
  }

  if (isActive) {
    return (
      <form action={deactivateUserAction} className="min-w-0">
        <input type="hidden" name="userId" value={userId} />
        <Button type="submit" variant="danger" className={cn("w-full", actionButtonClass)}>
          <Trash2 size={15} aria-hidden="true" />
          <span className="hidden sm:inline">Deactivate</span>
          <span className="sm:hidden">Remove</span>
        </Button>
      </form>
    );
  }

  return (
    <form action={restoreUserAction} className="min-w-0">
      <input type="hidden" name="userId" value={userId} />
      <Button type="submit" className={cn("w-full", actionButtonClass)}>
        <RotateCcw size={15} aria-hidden="true" />
        <span className="hidden sm:inline">Restore Access</span>
        <span className="sm:hidden">Restore</span>
      </Button>
    </form>
  );
}

function CurrentUserBadge() {
  return (
    <span className="mt-2 block w-fit rounded-md border border-blue-100 bg-blue-50 px-2 py-1 text-xs font-semibold text-gra-blue">
      Current user
    </span>
  );
}

function UserStatus({ isActive, className }: { isActive: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "flex h-10 items-center justify-center rounded-md border px-3 text-xs font-semibold",
        isActive
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-100 text-slate-500",
        className,
      )}
    >
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

function roleLabel(role: UserRole): string {
  return role === "admin" ? "Admin" : "Staff";
}
