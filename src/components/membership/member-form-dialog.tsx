"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Pencil, UserPlus } from "lucide-react";
import {
  createMemberAction,
  updateMemberAction,
} from "@/app/(dashboard)/membership/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  GenderOption,
  MemberRecord,
  MembershipStatus,
} from "@/types/membership";

interface MemberFormDialogProps {
  mode: "create" | "edit";
  member?: MemberRecord;
}

export function MemberFormDialog({ mode, member }: MemberFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [gender, setGender] = useState<GenderOption>(
    member?.gender ?? "Male"
  );
  const [maritalStatus, setMaritalStatus] = useState<string>(
    member?.marital_status ?? "Single"
  );
  const [status, setStatus] = useState<MembershipStatus>(
    member?.status ?? "active"
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    formData.set("gender", gender);
    formData.set("marital_status", maritalStatus);
    formData.set("status", status);

    const res =
      mode === "create"
        ? await createMemberAction(formData)
        : await updateMemberAction(member!.id, formData);

    setLoading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={cn(
          buttonVariants({
            variant: mode === "create" ? "default" : "outline",
            size: "sm",
          }),
          mode === "create"
            ? "bg-slate-900 text-white hover:bg-slate-800"
            : "border-slate-200 bg-white text-slate-700"
        )}
      >
        {mode === "create" ? (
          <>
            <UserPlus className="mr-2 h-4 w-4" />
            Register Member
          </>
        ) : (
          <>
            <Pencil className="mr-2 h-4 w-4" />
            Edit Profile
          </>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "create"
              ? "Register New Church Member"
              : `Edit Member · ${member?.member_code}`}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "A unique LFANM member ID will be generated automatically."
              : "Update member contact details, personal information, or status."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Name Row */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="first_name">First Name *</Label>
              <Input
                id="first_name"
                name="first_name"
                required
                defaultValue={member?.first_name ?? ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="middle_name">Middle Name</Label>
              <Input
                id="middle_name"
                name="middle_name"
                defaultValue={member?.middle_name ?? ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="last_name">Last Name *</Label>
              <Input
                id="last_name"
                name="last_name"
                required
                defaultValue={member?.last_name ?? ""}
              />
            </div>
          </div>

          {/* Photograph + Gender + DOB */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="photo">Photograph (Max 5 MB)</Label>
              <Input
                id="photo"
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Gender *</Label>
              <Select
                value={gender}
                onValueChange={(val) => {
                  if (val) setGender(val as GenderOption);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="date_of_birth">Date of Birth</Label>
              <Input
                id="date_of_birth"
                name="date_of_birth"
                type="date"
                defaultValue={member?.date_of_birth ?? ""}
              />
            </div>
          </div>

          {/* Contact Row */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                name="phone"
                placeholder="+231 ..."
                defaultValue={member?.phone ?? ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="member@example.com"
                defaultValue={member?.email ?? ""}
              />
            </div>
          </div>

          {/* Address & Country */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="residential_address">Residential Address</Label>
              <Input
                id="residential_address"
                name="residential_address"
                placeholder="Quarter / Community, Ganta"
                defaultValue={member?.residential_address ?? ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                name="country"
                defaultValue={member?.country ?? "Liberia"}
              />
            </div>
          </div>

          {/* Occupation, Marital Status, Emergency Contact */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="occupation">Occupation</Label>
              <Input
                id="occupation"
                name="occupation"
                defaultValue={member?.occupation ?? ""}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Marital Status</Label>
              <Select
                value={maritalStatus}
                onValueChange={(val) => {
                  if (val) setMaritalStatus(val);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Single">Single</SelectItem>
                  <SelectItem value="Married">Married</SelectItem>
                  <SelectItem value="Widowed">Widowed</SelectItem>
                  <SelectItem value="Divorced">Divorced</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="emergency_contact">Emergency Contact</Label>
              <Input
                id="emergency_contact"
                name="emergency_contact"
                placeholder="Name & phone"
                defaultValue={member?.emergency_contact ?? ""}
              />
            </div>
          </div>

          {/* Date Joined & Membership Status */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="date_joined">Date Joined</Label>
              <Input
                id="date_joined"
                name="date_joined"
                type="date"
                defaultValue={
                  member?.date_joined ?? new Date().toISOString().slice(0, 10)
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Membership Status</Label>
              <Select
                value={status}
                onValueChange={(val) => {
                  if (val) setStatus(val as MembershipStatus);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="transferred">Transferred</SelectItem>
                  <SelectItem value="deceased">Deceased</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              rows={3}
              placeholder="Ministry interests, family links, or pastoral notes..."
              defaultValue={member?.notes ?? ""}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-slate-900 text-white hover:bg-slate-800"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "create" ? "Save Member" : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}