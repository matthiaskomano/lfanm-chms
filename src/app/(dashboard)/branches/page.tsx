import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BranchesHub } from "../../../components/branches/branches-hub";
import type {
  BranchStaffProfile,
  BranchWithStats,
  ChurchBranch,
} from "@/types/branch";

export const dynamic = "force-dynamic";

export default async function BranchesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (currentProfile?.role !== "administrator") {
    redirect("/dashboard");
  }

  const [{ data: churchesData }, { data: staffData }, { data: membersData }] =
    await Promise.all([
      supabase
        .from("churches")
        .select("*")
        .order("is_headquarters", { ascending: false })
        .order("name", { ascending: true }),
      supabase
        .from("profiles")
        .select("id, full_name, email, role, church_id")
        .in("role", ["pastor", "secretary"])
        .order("full_name", { ascending: true }),
      supabase.from("members").select("church_id"),
    ]);

  const churches = (churchesData ?? []) as ChurchBranch[];
  const allStaff = (staffData ?? []) as BranchStaffProfile[];

  const memberCountByBranch = new Map<string, number>();
  for (const m of membersData ?? []) {
    if (m.church_id) {
      memberCountByBranch.set(
        m.church_id,
        (memberCountByBranch.get(m.church_id) ?? 0) + 1
      );
    }
  }

  const branchesWithStats: BranchWithStats[] = churches.map((church) => ({
    ...church,
    member_count: memberCountByBranch.get(church.id) ?? 0,
    staff: allStaff.filter((s) => s.church_id === church.id),
  }));

  return <BranchesHub branches={branchesWithStats} allStaff={allStaff} />;
}