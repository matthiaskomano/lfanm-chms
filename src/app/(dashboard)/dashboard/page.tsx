import { getCurrentProfile } from "@/lib/auth/session";
import { getDashboardData } from "@/lib/dashboard/queries";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { PastorDashboard } from "@/components/dashboard/pastor-dashboard";
import { SecretaryDashboard } from "@/components/dashboard/secretary-dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const profile = await getCurrentProfile();
  const data = await getDashboardData(
    profile.church_id,
    profile.role === "administrator"
  );

  return (
    <div className="min-w-0 space-y-5">
      {profile.role === "administrator" ? (
        <AdminDashboard data={data} />
      ) : profile.role === "pastor" ? (
        <PastorDashboard data={data} />
      ) : (
        <SecretaryDashboard data={data} />
      )}
    </div>
  );
}