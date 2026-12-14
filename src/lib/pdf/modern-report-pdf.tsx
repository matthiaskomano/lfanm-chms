import React from "react";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { format, parseISO } from "date-fns";
import { formatLRD, formatUSD } from "@/lib/format";
import type { WeeklyReportFull } from "@/types/weekly-report";

const NAVY = "#0f172a";
const EMERALD = "#047857";
const EMERALD_LIGHT = "#ecfdf5";
const SLATE_BG = "#f8fafc";
const BORDER = "#cbd5e1";
const MUTED = "#64748b";

const styles = StyleSheet.create({
  page: {
    paddingTop: 26,
    paddingBottom: 34,
    paddingHorizontal: 30,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: NAVY,
  },
  draftPill: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#f59e0b",
    borderRadius: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginBottom: 8,
    textAlign: "center",
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: "#92400e",
  },
  heroBanner: {
    backgroundColor: NAVY,
    borderRadius: 6,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  heroLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  logoWrap: {
    width: 40,
    height: 40,
    borderRadius: 6,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  logoImg: {
    width: 34,
    height: 34,
    objectFit: "contain",
  },
  logoText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: EMERALD,
  },
  heroTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    color: "#ffffff",
  },
  heroSub: {
    fontSize: 8.5,
    color: "#6ee7b7",
    marginTop: 1,
  },
  heroAddr: {
    fontSize: 7.5,
    color: "#cbd5e1",
    marginTop: 2,
  },
  heroBadge: {
    backgroundColor: EMERALD,
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignItems: "flex-end",
  },
  heroBadgeLabel: {
    fontSize: 7,
    color: "#d1fae5",
    textTransform: "uppercase",
  },
  heroBadgeVal: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: "#ffffff",
    marginTop: 1,
  },
  pageTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1.5,
    borderBottomColor: EMERALD,
    paddingBottom: 5,
    marginBottom: 10,
  },
  metaStrip: {
    flexDirection: "row",
    backgroundColor: SLATE_BG,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 5,
    padding: 7,
    marginBottom: 10,
    justifyContent: "space-between",
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 7,
    color: MUTED,
    textTransform: "uppercase",
  },
  metaVal: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    color: NAVY,
    marginTop: 1,
  },
  sectionTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    color: EMERALD,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 8,
    marginBottom: 4,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 5,
    marginBottom: 4,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: SLATE_BG,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 4,
    paddingVertical: 5,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  kpiHighlight: {
    backgroundColor: EMERALD_LIGHT,
    borderColor: "#6ee7b7",
  },
  kpiLabel: {
    fontSize: 7,
    color: MUTED,
  },
  kpiValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    color: NAVY,
    marginTop: 1,
  },
  cardBox: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 5,
    padding: 8,
    backgroundColor: "#ffffff",
  },
  tableWrap: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 5,
    overflow: "hidden",
  },
  thRow: {
    flexDirection: "row",
    backgroundColor: NAVY,
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    paddingVertical: 4.5,
    paddingHorizontal: 6,
  },
  tdRow: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: "#e2e8f0",
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    fontSize: 8.5,
  },
  tdRowAlt: {
    backgroundColor: SLATE_BG,
  },
  totalRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: NAVY,
    backgroundColor: EMERALD_LIGHT,
    paddingVertical: 4.5,
    paddingHorizontal: 6,
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    color: EMERALD,
  },
  right: {
    textAlign: "right",
  },
  bold: {
    fontFamily: "Helvetica-Bold",
  },
  twoCol: {
    flexDirection: "row",
    gap: 10,
  },
  col: {
    flex: 1,
  },
  sigCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 5,
    backgroundColor: SLATE_BG,
    padding: 10,
    marginTop: 10,
  },
  sigLine: {
    borderBottomWidth: 1,
    borderBottomColor: "#94a3b8",
    paddingBottom: 3,
    minHeight: 16,
    fontFamily: "Helvetica-Oblique",
    fontSize: 9,
  },
  notesBox: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 5,
    padding: 10,
    minHeight: 115,
    lineHeight: 1.5,
    backgroundColor: "#ffffff",
  },
  footer: {
    position: "absolute",
    bottom: 14,
    left: 30,
    right: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: BORDER,
    paddingTop: 4,
    fontSize: 7.5,
    color: MUTED,
  },
});

function fmtDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return format(parseISO(iso), "MMM d, yyyy");
  } catch {
    return iso;
  }
}

export function ModernReportPdf({ report }: { report: WeeklyReportFull }) {
  const fs = report.financial_summary;
  const isOfficial = report.status === "approved";

  return (
    <Document
      title={`${report.report_ref} — ${report.church_name}`}
      author={report.prepared_by_name || report.prepared_by_profile_name}
    >
      {/* ================= PAGE 1 ================= */}
      <Page size="A4" style={styles.page}>
        {!isOfficial && (
          <View style={styles.draftPill}>
            <Text>
              STATUS: {report.status.toUpperCase()} — UNAPPROVED PREVIEW COPY (v
              {report.version})
            </Text>
          </View>
        )}

        {/* Modern Navy Hero Header */}
        <View style={styles.heroBanner}>
          <View style={styles.heroLeft}>
            <View style={styles.logoWrap}>
              {report.church_logo_url ? (
                <Image src={report.church_logo_url} style={styles.logoImg} />
              ) : (
                <Text style={styles.logoText}>LFANM</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>{report.church_name}</Text>
              {report.church_branch && (
                <Text style={styles.heroSub}>{report.church_branch}</Text>
              )}
              {report.church_address && (
                <Text style={styles.heroAddr}>{report.church_address}</Text>
              )}
            </View>
          </View>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeLabel}>Weekly Report</Text>
            <Text style={styles.heroBadgeVal}>{report.report_ref}</Text>
          </View>
        </View>

        {/* Reporting Metadata */}
        <View style={styles.metaStrip}>
          <View style={[styles.metaItem, { flex: 1.6 }]}>
            <Text style={styles.metaLabel}>Reporting Period</Text>
            <Text style={styles.metaVal}>{report.reporting_period}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Service Date</Text>
            <Text style={styles.metaVal}>{fmtDate(report.service_date)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Status / Version</Text>
            <Text style={styles.metaVal}>
              {report.status.toUpperCase()} · v{report.version}
            </Text>
          </View>
        </View>

        {/* Attendance KPIs */}
        <Text style={styles.sectionTitle}>Attendance Overview</Text>
        <View style={styles.kpiRow}>
          {[
            { label: "Men", val: report.men },
            { label: "Women", val: report.women },
            { label: "Boys", val: report.boys },
            { label: "Girls", val: report.girls },
            { label: "Total*", val: report.total_attendance, highlight: true },
            { label: "First-Timers", val: report.first_time_worshippers },
            { label: "Couples*", val: report.married_couples },
          ].map((k) => (
            <View
              key={k.label}
              style={[styles.kpiCard, k.highlight ? styles.kpiHighlight : {}]}
            >
              <Text style={styles.kpiLabel}>{k.label}</Text>
              <Text
                style={[
                  styles.kpiValue,
                  k.highlight ? { color: EMERALD } : {},
                ]}
              >
                {k.val}
              </Text>
            </View>
          ))}
        </View>
        <Text style={{ fontSize: 7, color: MUTED, marginBottom: 4 }}>
          *Total Attendance = Men + Women + Boys + Girls. Married Couples are
          tracked as an additional statistic.
        </Text>

        {/* Message */}
        <Text style={styles.sectionTitle}>Message &amp; Teaching</Text>
        <View style={[styles.cardBox, styles.twoCol]}>
          <View style={styles.col}>
            <Text style={styles.metaLabel}>Sunday School Teacher</Text>
            <Text style={[styles.metaVal, { marginBottom: 5 }]}>
              {report.sunday_school_teacher || "—"}
            </Text>
            <Text style={styles.metaLabel}>Preacher</Text>
            <Text style={styles.metaVal}>{report.preacher_name || "—"}</Text>
          </View>
          <View style={styles.col}>
            <Text style={styles.metaLabel}>Sermon Theme</Text>
            <Text style={[styles.metaVal, { marginBottom: 5 }]}>
              {report.sermon_theme || "—"}
            </Text>
            <Text style={styles.metaLabel}>Scripture Text</Text>
            <Text style={styles.metaVal}>{report.scripture_text || "—"}</Text>
          </View>
        </View>

        {/* Offerings */}
        <Text style={styles.sectionTitle}>Financial Report — Offerings</Text>
        <View style={styles.tableWrap}>
          <View style={styles.thRow}>
            <Text style={{ flex: 3 }}>Offering Category</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>LRD</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>USD</Text>
          </View>
          {report.offerings.map((o, idx) => (
            <View
              key={idx}
              style={[styles.tdRow, idx % 2 === 1 ? styles.tdRowAlt : {}]}
            >
              <Text style={{ flex: 3 }}>{o.category_name}</Text>
              <Text style={[styles.right, { flex: 1.5 }]}>
                {formatLRD(o.amount_lrd)}
              </Text>
              <Text style={[styles.right, { flex: 1.5 }]}>
                {formatUSD(o.amount_usd)}
              </Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={{ flex: 3 }}>Total Offerings</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.offerings_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.offerings_usd)}
            </Text>
          </View>
        </View>

        {/* Tithes */}
        <Text style={styles.sectionTitle}>
          Tithe Payment ({report.tithes.length} Entries)
        </Text>
        <View style={styles.tableWrap}>
          <View style={styles.thRow}>
            <Text style={{ width: 24 }}>#</Text>
            <Text style={{ flex: 3 }}>Contributor Name</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>LRD</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>USD</Text>
          </View>
          {report.tithes.length === 0 ? (
            <View style={styles.tdRow}>
              <Text style={{ color: MUTED }}>No tithe entries recorded.</Text>
            </View>
          ) : (
            report.tithes.map((t, idx) => (
              <View
                key={idx}
                style={[styles.tdRow, idx % 2 === 1 ? styles.tdRowAlt : {}]}
                wrap={false}
              >
                <Text style={{ width: 24, color: MUTED }}>{idx + 1}</Text>
                <Text style={{ flex: 3 }}>{t.contributor_name}</Text>
                <Text style={[styles.right, { flex: 1.5 }]}>
                  {formatLRD(t.amount_lrd)}
                </Text>
                <Text style={[styles.right, { flex: 1.5 }]}>
                  {formatUSD(t.amount_usd)}
                </Text>
              </View>
            ))
          )}
          <View style={styles.totalRow}>
            <Text style={{ width: 24 }} />
            <Text style={{ flex: 3 }}>Total Tithes</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.tithes_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.tithes_usd)}
            </Text>
          </View>
        </View>

        {/* Deduction List */}
        <Text style={styles.sectionTitle}>
          Deduction List (Pastoral Milestones)
        </Text>
        <View style={styles.cardBox} wrap={false}>
          <View style={[styles.kpiRow, { marginBottom: 6 }]}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Children Dedicated</Text>
              <Text style={styles.kpiValue}>
                {report.children_dedicated_count}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Rededicated</Text>
              <Text style={styles.kpiValue}>
                {report.persons_rededicated_count}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Persons Saved</Text>
              <Text style={styles.kpiValue}>{report.persons_saved_count}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Baptized</Text>
              <Text style={styles.kpiValue}>
                {report.persons_baptized_count}
              </Text>
            </View>
          </View>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.metaLabel}>Names of Children Dedicated</Text>
              <Text style={{ fontSize: 8.5, marginTop: 2 }}>
                {report.dedicated_names.length > 0
                  ? report.dedicated_names.join(", ")
                  : "None listed"}
              </Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.metaLabel}>Names of Persons Baptized</Text>
              <Text style={{ fontSize: 8.5, marginTop: 2 }}>
                {report.baptized_names.length > 0
                  ? report.baptized_names.join(", ")
                  : "None listed"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {report.church_name} · {report.report_ref}
          </Text>
          <Text>Page 1 of 3 · Modern Report</Text>
        </View>
      </Page>

      {/* ================= PAGE 2 ================= */}
      <Page size="A4" style={styles.page}>
        {!isOfficial && (
          <View style={styles.draftPill}>
            <Text>
              STATUS: {report.status.toUpperCase()} — UNAPPROVED PREVIEW COPY (v
              {report.version})
            </Text>
          </View>
        )}

        <View style={styles.pageTopBar}>
          <Text style={[styles.bold, { fontSize: 10 }]}>
            {report.church_name}
          </Text>
          <Text style={{ fontSize: 8, color: MUTED }}>
            {report.report_ref} · {report.reporting_period}
          </Text>
        </View>

        {/* Donations */}
        <Text style={styles.sectionTitle}>
          Donations ({report.donations.length} Entries)
        </Text>
        <View style={styles.tableWrap}>
          <View style={styles.thRow}>
            <Text style={{ width: 24 }}>#</Text>
            <Text style={{ flex: 2.2 }}>Donor Name</Text>
            <Text style={{ flex: 2 }}>Purpose</Text>
            <Text style={[styles.right, { flex: 1.4 }]}>LRD</Text>
            <Text style={[styles.right, { flex: 1.4 }]}>USD</Text>
          </View>
          {report.donations.length === 0 ? (
            <View style={styles.tdRow}>
              <Text style={{ color: MUTED }}>No donations recorded.</Text>
            </View>
          ) : (
            report.donations.map((d, idx) => (
              <View
                key={idx}
                style={[styles.tdRow, idx % 2 === 1 ? styles.tdRowAlt : {}]}
                wrap={false}
              >
                <Text style={{ width: 24, color: MUTED }}>{idx + 1}</Text>
                <Text style={{ flex: 2.2 }}>{d.donor_name}</Text>
                <Text style={{ flex: 2, color: MUTED }}>
                  {d.purpose || "—"}
                </Text>
                <Text style={[styles.right, { flex: 1.4 }]}>
                  {formatLRD(d.amount_lrd)}
                </Text>
                <Text style={[styles.right, { flex: 1.4 }]}>
                  {formatUSD(d.amount_usd)}
                </Text>
              </View>
            ))
          )}
          <View style={styles.totalRow}>
            <Text style={{ width: 24 }} />
            <Text style={{ flex: 4.2 }}>Total Donations</Text>
            <Text style={[styles.right, { flex: 1.4 }]}>
              {formatLRD(fs.donations_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.4 }]}>
              {formatUSD(fs.donations_usd)}
            </Text>
          </View>
        </View>

        {/* Expenditure */}
        <Text style={styles.sectionTitle}>
          Expenditure ({report.expenditures.length} Entries)
        </Text>
        <View style={styles.tableWrap}>
          <View style={styles.thRow}>
            <Text style={{ width: 24 }}>#</Text>
            <Text style={{ flex: 2.8 }}>Item Description</Text>
            <Text style={[styles.right, { width: 32 }]}>Qty</Text>
            <Text style={[styles.right, { flex: 1.1 }]}>Unit</Text>
            <Text style={[styles.right, { flex: 1.4 }]}>Total LRD</Text>
            <Text style={[styles.right, { flex: 1.4 }]}>Total USD</Text>
          </View>
          {report.expenditures.length === 0 ? (
            <View style={styles.tdRow}>
              <Text style={{ color: MUTED }}>No expenditure recorded.</Text>
            </View>
          ) : (
            report.expenditures.map((ex, idx) => (
              <View
                key={idx}
                style={[styles.tdRow, idx % 2 === 1 ? styles.tdRowAlt : {}]}
                wrap={false}
              >
                <Text style={{ width: 24, color: MUTED }}>{idx + 1}</Text>
                <Text style={{ flex: 2.8 }}>{ex.item_description}</Text>
                <Text style={[styles.right, { width: 32 }]}>{ex.quantity}</Text>
                <Text style={[styles.right, { flex: 1.1 }]}>
                  {ex.unit_cost.toFixed(2)}
                </Text>
                <Text style={[styles.right, { flex: 1.4 }]}>
                  {formatLRD(ex.total_lrd)}
                </Text>
                <Text style={[styles.right, { flex: 1.4 }]}>
                  {formatUSD(ex.total_usd)}
                </Text>
              </View>
            ))
          )}
          <View
            style={[
              styles.totalRow,
              { backgroundColor: "#fef2f2", color: "#b91c1c" },
            ]}
          >
            <Text style={{ width: 24 }} />
            <Text style={{ flex: 3.9 }}>Total Expenditure</Text>
            <Text style={{ width: 32 }} />
            <Text style={[styles.right, { flex: 1.4 }]}>
              {formatLRD(fs.total_expenditure_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.4 }]}>
              {formatUSD(fs.total_expenditure_usd)}
            </Text>
          </View>
        </View>

        {/* Financial Summary */}
        <Text style={styles.sectionTitle}>
          Financial Summary (LRD &amp; USD Separate)
        </Text>
        <View style={styles.tableWrap} wrap={false}>
          <View style={styles.thRow}>
            <Text style={{ flex: 3 }}>Financial Line Item</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>LRD</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>USD</Text>
          </View>
          <View style={styles.tdRow}>
            <Text style={{ flex: 3 }}>Total Offerings</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.offerings_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.offerings_usd)}
            </Text>
          </View>
          <View style={[styles.tdRow, styles.tdRowAlt]}>
            <Text style={{ flex: 3 }}>Total Tithes</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.tithes_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.tithes_usd)}
            </Text>
          </View>
          <View style={[styles.tdRow, { backgroundColor: "#f1f5f9" }]}>
            <Text style={[styles.bold, { flex: 3 }]}>
              Grand Total (Offerings + Tithes)
            </Text>
            <Text style={[styles.bold, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.grand_total_lrd)}
            </Text>
            <Text style={[styles.bold, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.grand_total_usd)}
            </Text>
          </View>
          <View style={styles.tdRow}>
            <Text style={{ flex: 3 }}>Donations (Listed Separately)</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.donations_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.donations_usd)}
            </Text>
          </View>
          <View style={[styles.tdRow, styles.tdRowAlt]}>
            <Text style={[styles.bold, { flex: 3 }]}>
              Total Income (Offerings + Tithes + Donations)
            </Text>
            <Text style={[styles.bold, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.total_income_lrd)}
            </Text>
            <Text style={[styles.bold, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.total_income_usd)}
            </Text>
          </View>
          <View style={styles.tdRow}>
            <Text style={{ flex: 3, color: "#b91c1c" }}>Total Expenditure</Text>
            <Text style={[styles.right, { flex: 1.5, color: "#b91c1c" }]}>
              {formatLRD(fs.total_expenditure_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5, color: "#b91c1c" }]}>
              {formatUSD(fs.total_expenditure_usd)}
            </Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={{ flex: 3 }}>
              Net Balance (Total Income - Total Expenditure)
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.balance_lrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.balance_usd)}
            </Text>
          </View>
        </View>

        {/* Received / Deposited By */}
        <View style={styles.sigCard} wrap={false}>
          <Text style={[styles.metaLabel, { marginBottom: 6 }]}>
            Received / Deposited By
          </Text>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.sigLine}>
                {report.received_deposited_by || ""}
              </Text>
              <Text style={[styles.metaLabel, { marginTop: 3 }]}>
                Name of Recipient / Depositor
              </Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.sigLine}>
                {report.received_signature || ""}
              </Text>
              <Text style={[styles.metaLabel, { marginTop: 3 }]}>Signature</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {report.church_name} · {report.report_ref}
          </Text>
          <Text>Page 2 of 3 · Modern Report</Text>
        </View>
      </Page>

      {/* ================= PAGE 3 ================= */}
      <Page size="A4" style={styles.page}>
        {!isOfficial && (
          <View style={styles.draftPill}>
            <Text>
              STATUS: {report.status.toUpperCase()} — UNAPPROVED PREVIEW COPY (v
              {report.version})
            </Text>
          </View>
        )}

        <View style={styles.pageTopBar}>
          <Text style={[styles.bold, { fontSize: 10 }]}>
            {report.church_name}
          </Text>
          <Text style={{ fontSize: 8, color: MUTED }}>
            {report.report_ref} · {report.reporting_period}
          </Text>
        </View>

        {/* Report Preparation & Pastoral Sign-Off */}
        <View style={styles.sigCard} wrap={false}>
          <Text style={[styles.metaLabel, { marginBottom: 6 }]}>
            Report Prepared By
          </Text>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.sigLine}>
                {report.prepared_by_name || report.prepared_by_profile_name}
              </Text>
              <Text style={[styles.metaLabel, { marginTop: 3 }]}>
                Church Secretary / Preparer
              </Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.sigLine}>
                {report.prepared_signature || ""}
              </Text>
              <Text style={[styles.metaLabel, { marginTop: 3 }]}>Signature</Text>
            </View>
          </View>

          <Text style={[styles.metaLabel, { marginTop: 14, marginBottom: 6 }]}>
            Pastoral Approval Verification
          </Text>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.sigLine}>
                {isOfficial
                  ? report.reviewed_by_profile_name || "Authorized Approver"
                  : "Pending Approval"}
              </Text>
              <Text style={[styles.metaLabel, { marginTop: 3 }]}>
                Approving Pastor
              </Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.sigLine}>
                {isOfficial ? fmtDate(report.reviewed_at) : "—"}
              </Text>
              <Text style={[styles.metaLabel, { marginTop: 3 }]}>
                Date Approved
              </Text>
            </View>
          </View>
        </View>

        {/* Comments */}
        <Text style={[styles.sectionTitle, { marginTop: 14 }]}>Comments</Text>
        <View style={styles.notesBox}>
          <Text>{report.comments || "No comments recorded for this week."}</Text>
        </View>

        {/* Activities During the Week */}
        <Text style={[styles.sectionTitle, { marginTop: 14 }]}>
          Activities During the Week
        </Text>
        <View style={[styles.notesBox, { minHeight: 195 }]}>
          <Text>
            {report.activities_during_week ||
              "No weekly activities recorded for this reporting period."}
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {report.church_name} · {report.report_ref}
          </Text>
          <Text>Page 3 of 3 · Modern Report</Text>
        </View>
      </Page>
    </Document>
  );
}