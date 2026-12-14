import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import type { NotificationItem } from "@/lib/notifications";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { data: notifData } = await supabase
    .from("notifications")
    .select("id, title, message, link, is_read, created_at")
    .eq("recipient_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(12);

  const notifications = (notifData ?? []) as NotificationItem[];

  return (
    <div className="flex min-h-screen bg-[#F4F7FB] text-slate-900">
      <aside className="hidden w-64 shrink-0 bg-[#0D2B4E] shadow-md lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <Sidebar role={profile.role} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          fullName={profile.full_name}
          email={profile.email}
          role={profile.role}
          notifications={notifications}
        />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}