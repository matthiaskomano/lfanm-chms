"use client";

import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, Power, PowerOff, Trash2 } from "lucide-react";
import {
  deleteUserAction,
  sendUserPasswordResetAction,
  toggleUserStatusAction,
  updateUserRoleAction,
} from "@/app/(dashboard)/users/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { UserProfile, UserRole } from "@/types/auth";

type UserRow = UserProfile & { phone?: string | null; created_at: string };

interface UsersTableProps {
  users: UserRow[];
  currentUserId: string;
}

export function UsersTable({ users, currentUserId }: UsersTableProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleRoleChange = async (userId: string, role: UserRole) => {
    setBusyId(userId);
    const res = await updateUserRoleAction(userId, role);
    setBusyId(null);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const handleToggleStatus = async (userId: string, nextActive: boolean) => {
    setBusyId(userId);
    const res = await toggleUserStatusAction(userId, nextActive);
    setBusyId(null);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const handlePasswordReset = async (userId: string, email: string) => {
    setBusyId(userId);
    const res = await sendUserPasswordResetAction(email);
    setBusyId(null);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setDeleting(true);
    setBusyId(userToDelete.id);

    try {
      const res = await deleteUserAction(userToDelete.id);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(res.success ?? "User permanently deleted.");
        setUserToDelete(null);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete user."
      );
    } finally {
      setDeleting(false);
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Staff Member</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              const isBusy = busyId === u.id;

              return (
                <TableRow key={u.id}>
                  <TableCell>
                    <p className="font-medium text-slate-900">
                      {u.full_name}{" "}
                      {isSelf && (
                        <span className="text-xs text-slate-400">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </TableCell>

                  <TableCell>
                    <Select
                      disabled={isSelf || isBusy}
                      defaultValue={u.role}
                      onValueChange={(val) =>
                        handleRoleChange(u.id, val as UserRole)
                      }
                    >
                      <SelectTrigger className="w-36 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="administrator">
                          Administrator
                        </SelectItem>
                        <SelectItem value="pastor">Pastor</SelectItem>
                        <SelectItem value="secretary">Secretary</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={
                        u.is_active
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }
                    >
                      {u.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right space-x-2 whitespace-nowrap">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handlePasswordReset(u.id, u.email)}
                      title="Send password reset email"
                    >
                      <KeyRound className="h-3.5 w-3.5 mr-1" />
                      Reset
                    </Button>

                    {!isSelf && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() =>
                            handleToggleStatus(u.id, !u.is_active)
                          }
                          className={
                            u.is_active
                              ? "text-amber-700 hover:text-amber-800"
                              : "text-emerald-700 hover:text-emerald-800"
                          }
                        >
                          {u.is_active ? (
                            <>
                              <PowerOff className="h-3.5 w-3.5 mr-1" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <Power className="h-3.5 w-3.5 mr-1" />
                              Activate
                            </>
                          )}
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => setUserToDelete(u)}
                          title="Permanently delete user"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" />
                          Delete
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Permanent Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(userToDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) setUserToDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-red-700">
              Permanently Delete User?
            </DialogTitle>
            <DialogDescription>
              This will permanently remove{" "}
              <span className="font-semibold text-slate-900">
                {userToDelete?.full_name}
              </span>{" "}
              ({userToDelete?.email}) from the entire system, including their
              login account. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setUserToDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}