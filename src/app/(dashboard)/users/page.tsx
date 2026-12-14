import { ShieldCheck, UserCheck, UserCog, Users } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { InviteUserDialog } from "@/components/users/invite-user-dialog";
import { UsersTable } from "@/components/users/users-table";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const adminProfile = await requireRole(["administrator"]);
  const supabase = await createClient();

  const { data: users } = await supabase
    .from("profiles")
    .select(
      "id, church_id, email, full_name, phone, role, is_active, avatar_url, created_at"
    )
    .eq("church_id", adminProfile.church_id)
    .order("created_at", { ascending: true });

  const userList = users ?? [];
  const totalUsers = userList.length;
  const activeUsers = userList.filter((u) => u.is_active).length;
  const inactiveUsers = Math.max(0, totalUsers - activeUsers);
  const adminCount = userList.filter((u) => u.role === "administrator").length;
  const staffCount = userList.filter(
    (u) => u.role === "pastor" || u.role === "secretary"
  ).length;

  const kpiCards = [
    {
      title: "Total Accounts",
      value: totalUsers.toLocaleString(),
      meta: `${inactiveUsers} inactive`,
      metaColor: "text-sky-600",
      icon: Users,
      iconBg: "bg-sky-50 text-sky-600",
    },
    {
      title: "Active Users",
      value: activeUsers.toLocaleString(),
      meta: "Authorized to sign in",
      metaColor: "text-[#2E8B57]",
      icon: UserCheck,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Administrators",
      value: adminCount.toLocaleString(),
      meta: "Full system access",
      metaColor: "text-indigo-600",
      icon: ShieldCheck,
      iconBg: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Pastors & Secretaries",
      value: staffCount.toLocaleString(),
      meta: "Ministry & office roles",
      metaColor: "text-amber-600",
      icon: UserCog,
      iconBg: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Navy Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-4 py-5 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/5 blur-2xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-xs sm:h-14 sm:w-14">
              <ShieldCheck className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
                Users &amp; Roles
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Manage authorized Administrator, Pastor, and Secretary accounts.
              </p>
            </div>
          </div>

          {/* Right Action Area */}
          <div className="flex w-full items-center justify-end md:w-auto">
            <InviteUserDialog />
          </div>
        </div>
      </section>

      {/* 4-Card KPI Row (1-col mobile, 2-col tablet, 4-col desktop) */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-shadow hover:shadow-md"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-12 sm:w-12 ${item.iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-500">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xl font-bold tracking-tight text-[#0D2B4E] sm:text-2xl">
                  {item.value}
                </p>
                <p
                  className={`mt-0.5 truncate text-[11px] font-semibold ${item.metaColor}`}
                >
                  {item.meta}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Users Table */}
      <div className="min-w-0">
        <UsersTable users={userList} currentUserId={adminProfile.id} />
      </div>
    </div>
  );
}