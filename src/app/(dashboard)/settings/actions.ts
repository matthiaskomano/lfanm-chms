"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";

const churchProfileSchema = z.object({
  name: z.string().trim().min(2, "Church name is required."),
  branch_name: z.string().trim().optional(),
  address: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().email().or(z.literal("")).optional(),
  website: z.string().trim().optional(),
  country: z.string().trim().default("Liberia"),
});

const ALLOWED_LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function updateChurchProfileAction(formData: FormData) {
  const profile = await requireRole(["administrator"]);
  const parsed = churchProfileSchema.safeParse({
    name: formData.get("name"),
    branch_name: formData.get("branch_name") || "",
    address: formData.get("address") || "",
    phone: formData.get("phone") || "",
    email: formData.get("email") || "",
    website: formData.get("website") || "",
    country: formData.get("country") || "Liberia",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  let logoUrl: string | undefined;

  const logoFile = formData.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    if (!ALLOWED_LOGO_TYPES.includes(logoFile.type)) {
      return { error: "Logo must be a JPG, PNG, or WebP image." };
    }
    if (logoFile.size > 5 * 1024 * 1024) {
      return { error: "Logo must be smaller than 5 MB." };
    }
    const ext = logoFile.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${profile.church_id}/logo-${Date.now()}.${ext}`;
    const buffer = await logoFile.arrayBuffer();

    const { error: uploadErr } = await supabase.storage
      .from("church-assets")
      .upload(path, buffer, {
        contentType: logoFile.type,
        upsert: true,
      });

    if (uploadErr) {
      return { error: `Logo upload failed: ${uploadErr.message}` };
    }

    const { data: pub } = supabase.storage
      .from("church-assets")
      .getPublicUrl(path);
    logoUrl = pub.publicUrl;
  }

  const d = parsed.data;
  const updatePayload: Record<string, unknown> = {
    name: d.name,
    branch_name: d.branch_name || null,
    address: d.address || null,
    phone: d.phone || null,
    email: d.email || null,
    website: d.website || null,
    country: d.country || "Liberia",
    updated_at: new Date().toISOString(),
  };
  if (logoUrl) {
    updatePayload.logo_url = logoUrl;
  }

  const { error } = await supabase
    .from("churches")
    .update(updatePayload)
    .eq("id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "CHURCH_PROFILE_UPDATED",
    recordType: "churches",
    recordId: profile.church_id,
    details: { name: d.name, logo_updated: Boolean(logoUrl) },
  });

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { success: "Church profile saved." };
}

const settingsSchema = z.object({
  report_prefix: z.string().trim().min(2, "Report prefix is required."),
  reporting_period_label: z.string().trim().min(2),
  default_template: z.enum(["original", "modern"]),
  require_signatures: z.boolean(),
  default_approver_id: z.string().uuid().nullable().optional(),
  exchange_rate_usd_to_lrd: z
    .union([z.coerce.number().positive(), z.literal(""), z.null()])
    .optional(),
});

export async function updateChurchSettingsAction(input: {
  report_prefix: string;
  reporting_period_label: string;
  default_template: "original" | "modern";
  require_signatures: boolean;
  default_approver_id: string | null;
  exchange_rate_usd_to_lrd: number | null;
}) {
  const profile = await requireRole(["administrator"]);
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const rateVal =
    typeof d.exchange_rate_usd_to_lrd === "number"
      ? d.exchange_rate_usd_to_lrd
      : null;

  const { error } = await supabase
    .from("church_settings")
    .update({
      report_prefix: d.report_prefix.toUpperCase(),
      reporting_period_label: d.reporting_period_label,
      default_template: d.default_template,
      require_signatures: d.require_signatures,
      default_approver_id: d.default_approver_id || null,
      exchange_rate_usd_to_lrd: rateVal,
      updated_at: new Date().toISOString(),
    })
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "CHURCH_SETTINGS_UPDATED",
    recordType: "church_settings",
    details: {
      report_prefix: d.report_prefix,
      default_template: d.default_template,
      exchange_rate_usd_to_lrd: rateVal,
    },
  });

  revalidatePath("/settings");
  return { success: "Reporting and financial settings saved." };
}