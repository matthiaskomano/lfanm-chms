import { AlertTriangle } from "lucide-react";
import { getActiveChurchContext } from "@/lib/auth/church-context";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import type { NotificationItem } from "@/lib/notifications";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getActiveChurchContext();
  const { profile, activeChurch, isCentralAdmin } = ctx;
  const supabase = await createClient();

  const { data: notifData } = await supabase
    .from("notifications")
    .select("id, title, message, link, is_read, created_at")
    .eq("recipient_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(12);

  const notifications = (notifData ?? []) as NotificationItem[];

  const sidebarMinistryName =
    activeChurch?.name ?? "Life for All Nations Ministry";
  const sidebarBranchName = activeChurch
    ? activeChurch.branch_name || activeChurch.name
    : isCentralAdmin
      ? "Central Administration · All Churches"
      : "Word of Life Victory Center";
  const sidebarLogoUrl = activeChurch?.logo_url ?? null;

  // Strict UI isolation: only the Central Administrator receives the branch switcher list
  const headerBranches = isCentralAdmin ? ctx.branches : [];
  const headerSelectedChurchId = isCentralAdmin
    ? ctx.selectedChurchId
    : (activeChurch?.id ?? null);
  const activeBranchName = activeChurch
    ? activeChurch.branch_name || activeChurch.name
    : null;

  const isBranchInactive =
    !isCentralAdmin && activeChurch?.status === "inactive";

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-[#F4F7FB] text-slate-900 lg:h-screen lg:overflow-hidden">
      {/* Desktop Pinned Multi-Branch Sidebar */}
      <aside className="hidden h-full w-64 shrink-0 border-r border-white/10 bg-[#0D2B4E] shadow-md lg:flex lg:flex-col lg:overflow-hidden">
        <Sidebar
          role={profile.role}
          ministryName={sidebarMinistryName}
          branchName={sidebarBranchName}
          branchLogoUrl={sidebarLogoUrl}
        />
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:overflow-hidden">
        <Header
          fullName={profile.full_name}
          email={profile.email}
          role={profile.role}
          notifications={notifications}
          branches={headerBranches}
          selectedChurchId={headerSelectedChurchId}
          activeBranchName={activeBranchName}
        />

        {isBranchInactive && (
          <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 md:px-6">
            <div className="mx-auto flex max-w-[1600px] items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Your assigned branch (<strong>{sidebarBranchName}</strong>) is
                currently marked as inactive. Contact Central Administration for
                assistance.
              </span>
            </div>
          </div>
        )}

        <main className="flex-1 lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-[1600px] p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}