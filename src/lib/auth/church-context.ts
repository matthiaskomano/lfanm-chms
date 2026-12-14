import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/auth";

export const ACTIVE_BRANCH_COOKIE = "lfanm_active_church_id";

export interface ChurchBranch {
  id: string;
  name: string;
  branch_name: string | null;
  branch_code: string;
  location: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  status: "active" | "inactive";
  is_headquarters: boolean;
  pastor_name: string | null;
  secretary_name: string | null;
}

export interface AuthenticatedProfile {
  id: string;
  church_id: string | null;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  avatar_url: string | null;
}

export interface ActiveChurchContext {
  profile: AuthenticatedProfile;
  role: UserRole;
  isCentralAdmin: boolean;
  /** NULL means "All Churches" (only possible when isCentralAdmin === true) */
  selectedChurchId: string | null;
  /** The active branch record when a single church is in scope; null in "All Churches" mode */
  activeChurch: ChurchBranch | null;
  /** All registered branches (for Central Admin) or only the single assigned branch (for staff) */
  branches: ChurchBranch[];
}

export async function getActiveChurchContext(): Promise<ActiveChurchContext> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "id, church_id, email, full_name, phone, role, is_active, avatar_url"
    )
    .eq("id", user.id)
    .single();

  if (profileError || !profile || !profile.is_active) {
    redirect("/login?error=account_inactive");
  }

  const typedProfile = profile as AuthenticatedProfile;
  const isCentralAdmin = typedProfile.role === "administrator";

  // BRANCH USERS (Pastor & Secretary): Always locked to their assigned branch
  if (!isCentralAdmin) {
    if (!typedProfile.church_id) {
      redirect("/login?error=no_branch_assigned");
    }

    const { data: branch } = await supabase
      .from("churches")
      .select(
        "id, name, branch_name, branch_code, location, address, phone, email, logo_url, status, is_headquarters, pastor_name, secretary_name"
      )
      .eq("id", typedProfile.church_id)
      .single();

    if (!branch) {
      redirect("/login?error=branch_not_found");
    }

    const typedBranch = branch as ChurchBranch;

    return {
      profile: typedProfile,
      role: typedProfile.role,
      isCentralAdmin: false,
      selectedChurchId: typedBranch.id,
      activeChurch: typedBranch,
      branches: [typedBranch],
    };
  }

  // CENTRAL ADMINISTRATOR: Can inspect "all" or any registered branch
  const { data: allBranches } = await supabase
    .from("churches")
    .select(
      "id, name, branch_name, branch_code, location, address, phone, email, logo_url, status, is_headquarters, pastor_name, secretary_name"
    )
    .order("is_headquarters", { ascending: false })
    .order("name", { ascending: true });

  const branches = (allBranches ?? []) as ChurchBranch[];
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(ACTIVE_BRANCH_COOKIE)?.value;

  if (!rawCookie || rawCookie === "all") {
    return {
      profile: typedProfile,
      role: typedProfile.role,
      isCentralAdmin: true,
      selectedChurchId: null,
      activeChurch: null,
      branches,
    };
  }

  // Validate cookie against real database branches (never trust raw cookie input)
  const matchedBranch = branches.find((b) => b.id === rawCookie) ?? null;

  return {
    profile: typedProfile,
    role: typedProfile.role,
    isCentralAdmin: true,
    selectedChurchId: matchedBranch ? matchedBranch.id : null,
    activeChurch: matchedBranch,
    branches,
  };
}

/**
 * Helper for write mutations (e.g., creating a member, expense, or report):
 * Ensures a valid single church_id is always resolved on the server.
 */
export async function resolveWritableChurchId(
  requestedChurchId?: string | null
): Promise<{
  churchId: string;
  profile: AuthenticatedProfile;
  isCentralAdmin: boolean;
}> {
  const ctx = await getActiveChurchContext();

  if (!ctx.isCentralAdmin) {
    if (!ctx.selectedChurchId) {
      throw new Error("No church branch assigned to your account.");
    }
    return {
      churchId: ctx.selectedChurchId,
      profile: ctx.profile,
      isCentralAdmin: false,
    };
  }

  const candidateId =
    requestedChurchId ||
    ctx.selectedChurchId ||
    ctx.profile.church_id ||
    ctx.branches[0]?.id;

  const isValid = ctx.branches.some((b) => b.id === candidateId);
  if (!candidateId || !isValid) {
    throw new Error("Please select a valid church branch for this action.");
  }

  return {
    churchId: candidateId,
    profile: ctx.profile,
    isCentralAdmin: true,
  };
}