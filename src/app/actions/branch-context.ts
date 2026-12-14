"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ACTIVE_BRANCH_COOKIE } from "@/lib/auth/church-context";

export async function setActiveBranchAction(branchId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Unauthorized" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (!profile?.is_active || profile.role !== "administrator") {
    return {
      success: false,
      error: "Only the Central Administrator can switch church branches.",
    };
  }

  let validatedValue = "all";

  if (branchId && branchId !== "all") {
    const { data: church } = await supabase
      .from("churches")
      .select("id")
      .eq("id", branchId)
      .single();

    if (!church) {
      return { success: false, error: "Selected church branch was not found." };
    }
    validatedValue = church.id;
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_BRANCH_COOKIE, validatedValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  revalidatePath("/", "layout");
  return { success: true, activeBranchId: validatedValue };
}