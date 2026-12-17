"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveChurchContext } from "@/lib/auth/church-context";
import { getCurrentProfile, requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";

const RECEIPTS_BUCKET = "financial-receipts";

const ALLOWED_RECEIPT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

const transactionSchema = z.object({
  transaction_date: z.string().min(1, "Transaction date is required."),
  type: z.enum(["income", "expense"]),
  category_id: z.string().uuid("Select a valid financial category."),
  currency: z.enum(["LRD", "USD"]),
  amount: z.coerce.number().positive("Amount must be greater than zero."),
  description: z.string().trim().min(2, "Description is required."),
  contributor_name: z.string().trim().optional(),
  member_id: z.string().uuid().optional().or(z.literal("")),
  purpose: z.string().trim().optional(),
});

async function uploadReceiptFile(
  churchId: string,
  file: File
): Promise<{ path?: string; error?: string }> {
  if (!ALLOWED_RECEIPT_TYPES.includes(file.type)) {
    return { error: "Receipt must be a JPG, PNG, WebP, or PDF file." };
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return { error: "Receipt file must be smaller than 10 MB." };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = `${churchId}/${safeName}`;

  const supabase = await createClient();
  const buffer = await file.arrayBuffer();
  const { error } = await supabase.storage
    .from(RECEIPTS_BUCKET)
    .upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return { error: `Receipt upload failed: ${error.message}` };
  }
  return { path };
}

export async function recordTransactionAction(formData: FormData) {
  const profile = await requireRole(["administrator", "secretary"]);
  const ctx = await getActiveChurchContext();

  const targetChurchId =
    profile.role === "administrator"
      ? (ctx.selectedChurchId ?? profile.church_id)
      : profile.church_id;

  if (!targetChurchId) {
    return {
      error: "Select a specific church branch before recording a transaction.",
    };
  }

  const parsed = transactionSchema.safeParse({
    transaction_date: formData.get("transaction_date"),
    type: formData.get("type"),
    category_id: formData.get("category_id"),
    currency: formData.get("currency"),
    amount: formData.get("amount"),
    description: formData.get("description"),
    contributor_name: formData.get("contributor_name") || "",
    member_id: formData.get("member_id") || "",
    purpose: formData.get("purpose") || "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  let receiptPath: string | null = null;
  const receiptFile = formData.get("receipt");
  if (receiptFile instanceof File && receiptFile.size > 0) {
    const uploaded = await uploadReceiptFile(targetChurchId, receiptFile);
    if (uploaded.error) {
      return { error: uploaded.error };
    }
    receiptPath = uploaded.path ?? null;
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("financial_transactions")
    .insert({
      church_id: targetChurchId,
      transaction_date: d.transaction_date,
      category_id: d.category_id,
      type: d.type,
      currency: d.currency,
      amount: d.amount,
      description: d.description,
      contributor_name: d.contributor_name || null,
      member_id: d.member_id || null,
      purpose: d.purpose || null,
      receipt_url: receiptPath,
      entered_by: profile.id,
      verified_by: profile.role === "administrator" ? profile.id : null,
    })
    .select("id, reference_code")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to record transaction." };
  }

  await logAudit({
    churchId: targetChurchId,
    userId: profile.id,
    action: "FINANCIAL_TRANSACTION_RECORDED",
    recordType: "financial_transactions",
    recordId: inserted.id,
    details: {
      reference_code: inserted.reference_code,
      type: d.type,
      currency: d.currency,
      amount: d.amount,
      description: d.description,
    },
  });

  revalidatePath("/finance");
  revalidatePath("/donations");
  revalidatePath("/tithes");
  revalidatePath("/dashboard");
  return {
    success: `Transaction ${inserted.reference_code} recorded (${d.currency} ${d.amount.toFixed(2)}).`,
  };
}

export async function verifyTransactionAction(transactionId: string) {
  const profile = await requireRole(["administrator"]);
  const supabase = await createClient();

  const { data: tx, error } = await supabase
    .from("financial_transactions")
    .update({ verified_by: profile.id })
    .eq("id", transactionId)
    .eq("is_reversed", false)
    .select("id, reference_code, church_id")
    .single();

  if (error || !tx) {
    return { error: error?.message ?? "Unable to verify transaction." };
  }

  await logAudit({
    churchId: tx.church_id,
    userId: profile.id,
    action: "FINANCIAL_TRANSACTION_VERIFIED",
    recordType: "financial_transactions",
    recordId: transactionId,
    details: { reference_code: tx.reference_code },
  });

  revalidatePath("/finance");
  return { success: `Transaction ${tx.reference_code} marked as verified.` };
}

export async function reverseTransactionAction(
  transactionId: string,
  reason: string
) {
  const profile = await requireRole(["administrator"]);
  const trimmedReason = reason.trim();

  if (trimmedReason.length < 5) {
    return {
      error: "Provide a clear reason (at least 5 characters) for this reversal.",
    };
  }

  const supabase = await createClient();

  const { data: original, error: fetchErr } = await supabase
    .from("financial_transactions")
    .select("*")
    .eq("id", transactionId)
    .single();

  if (fetchErr || !original) {
    return { error: "Original transaction not found." };
  }

  if (original.is_reversed || original.type === "reversal") {
    return { error: "This transaction has already been reversed." };
  }

  // 1. Flag original transaction as reversed (never delete)
  const { error: updateErr } = await supabase
    .from("financial_transactions")
    .update({
      is_reversed: true,
      reversal_reason: trimmedReason,
      verified_by: profile.id,
    })
    .eq("id", transactionId);

  if (updateErr) {
    return { error: updateErr.message };
  }

  // 2. Append permanent compensating reversal entry in the original branch's ledger
  const { data: revRow, error: revErr } = await supabase
    .from("financial_transactions")
    .insert({
      church_id: original.church_id,
      transaction_date: new Date().toISOString().slice(0, 10),
      category_id: original.category_id,
      type: "reversal",
      currency: original.currency,
      amount: original.amount,
      description: `REVERSAL of ${original.reference_code ?? transactionId.slice(0, 8)}: ${trimmedReason}`,
      contributor_name: original.contributor_name,
      reversed_transaction_id: original.id,
      reversal_reason: trimmedReason,
      entered_by: profile.id,
      verified_by: profile.id,
    })
    .select("id, reference_code")
    .single();

  if (revErr) {
    return { error: revErr.message };
  }

  await logAudit({
    churchId: original.church_id,
    userId: profile.id,
    action: "FINANCIAL_TRANSACTION_REVERSED",
    recordType: "financial_transactions",
    recordId: original.id,
    details: {
      original_ref: original.reference_code,
      reversal_ref: revRow?.reference_code,
      currency: original.currency,
      amount: original.amount,
      reason: trimmedReason,
    },
  });

  revalidatePath("/finance");
  revalidatePath("/donations");
  revalidatePath("/tithes");
  revalidatePath("/dashboard");
  return {
    success: `Transaction ${original.reference_code} reversed via ${revRow?.reference_code}. Full history preserved.`,
  };
}

export async function getReceiptSignedUrlAction(receiptPath: string) {
  const profile = await getCurrentProfile();
  const isCentralAdmin = profile.role === "administrator";

  if (!isCentralAdmin && !receiptPath.startsWith(`${profile.church_id}/`)) {
    return { error: "Access denied to receipt file." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(RECEIPTS_BUCKET)
    .createSignedUrl(receiptPath, 300);

  if (error || !data?.signedUrl) {
    return { error: "Could not open receipt attachment." };
  }

  return { url: data.signedUrl };
}

const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required."),
  type: z.enum(["income", "expense"]),
  is_offering: z.boolean().default(false),
  department_tag: z.string().trim().default("General"),
});

export async function createFinancialCategoryAction(input: {
  name: string;
  type: "income" | "expense";
  is_offering: boolean;
  department_tag: string;
}) {
  const profile = await requireRole(["administrator"]);
  const ctx = await getActiveChurchContext();
  const targetChurchId = ctx.selectedChurchId ?? profile.church_id;

  if (!targetChurchId) {
    return {
      error: "Select a specific church branch before creating a category.",
    };
  }

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data: created, error } = await supabase
    .from("financial_categories")
    .insert({
      church_id: targetChurchId,
      name: d.name,
      type: d.type,
      is_offering: d.type === "income" ? d.is_offering : false,
      department_tag: d.department_tag || "General",
      is_active: true,
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: targetChurchId,
    userId: profile.id,
    action: "FINANCIAL_CATEGORY_CREATED",
    recordType: "financial_categories",
    recordId: created?.id,
    details: { name: d.name, type: d.type, department: d.department_tag },
  });

  revalidatePath("/finance");
  return { success: `Category "${d.name}" created.` };
}

export async function toggleFinancialCategoryAction(
  categoryId: string,
  isActive: boolean
) {
  const profile = await requireRole(["administrator"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("financial_categories")
    .update({ is_active: isActive })
    .eq("id", categoryId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/finance");
  return { success: isActive ? "Category enabled." : "Category disabled." };
}