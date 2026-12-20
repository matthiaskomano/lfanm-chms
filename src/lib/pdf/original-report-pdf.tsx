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

const styles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingBottom: 34,
    paddingHorizontal: 32,
    fontFamily: "Times-Roman",
    fontSize: 9.5,
    color: "#111827",
  },
  draftBanner: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#d97706",
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginBottom: 8,
    textAlign: "center",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    color: "#92400e",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1.5,
    borderBottomColor: "#111827",
    paddingBottom: 8,
    marginBottom: 10,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  logoImage: {
    width: 44,
    height: 44,
    objectFit: "contain",
  },
  logoFallbackText: {
    fontFamily: "Times-Bold",
    fontSize: 10,
    textAlign: "center",
  },
  headerCenter: {
    flex: 1,
    textAlign: "center",
  },
  churchName: {
    fontFamily: "Times-Bold",
    fontSize: 14,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  churchBranch: {
    fontFamily: "Times-Bold",
    fontSize: 10.5,
    marginTop: 1,
  },
  churchAddress: {
    fontSize: 8.5,
    marginTop: 2,
    color: "#374151",
  },
  docTitleBox: {
    borderWidth: 1,
    borderColor: "#111827",
    backgroundColor: "#f3f4f6",
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  docTitle: {
    fontFamily: "Times-Bold",
    fontSize: 10.5,
    textTransform: "uppercase",
  },
  refText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
  },
  miniHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#111827",
    paddingBottom: 4,
    marginBottom: 10,
    fontSize: 8,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    fontSize: 9,
  },
  sectionHeader: {
    fontFamily: "Times-Bold",
    fontSize: 9.5,
    textTransform: "uppercase",
    backgroundColor: "#e5e7eb",
    borderWidth: 1,
    borderColor: "#111827",
    paddingVertical: 3,
    paddingHorizontal: 6,
    marginTop: 7,
  },
  table: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#111827",
  },
  tr: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#4b5563",
    minHeight: 16,
    alignItems: "center",
  },
  trHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#111827",
    backgroundColor: "#f9fafb",
    fontFamily: "Times-Bold",
    minHeight: 17,
    alignItems: "center",
  },
  trTotal: {
    flexDirection: "row",
    backgroundColor: "#f3f4f6",
    fontFamily: "Times-Bold",
    minHeight: 18,
    alignItems: "center",
  },
  td: {
    paddingVertical: 2.5,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderRightColor: "#4b5563",
  },
  tdLast: {
    paddingVertical: 2.5,
    paddingHorizontal: 5,
  },
  right: {
    textAlign: "right",
  },
  center: {
    textAlign: "center",
  },
  bold: {
    fontFamily: "Times-Bold",
  },
  gridBox: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#111827",
    padding: 6,
  },
  twoCol: {
    flexDirection: "row",
    gap: 10,
  },
  col: {
    flex: 1,
  },
  fieldLine: {
    flexDirection: "row",
    marginBottom: 4,
  },
  fieldLabel: {
    fontFamily: "Times-Bold",
    width: 118,
  },
  fieldValue: {
    flex: 1,
    borderBottomWidth: 0.5,
    borderBottomColor: "#6b7280",
    paddingBottom: 1,
  },
  signatureBlock: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#111827",
    padding: 10,
  },
  sigRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
    marginTop: 8,
  },
  sigItem: {
    flex: 1,
  },
  sigLine: {
    borderBottomWidth: 0.75,
    borderBottomColor: "#111827",
    paddingBottom: 3,
    minHeight: 16,
    fontFamily: "Times-Italic",
  },
  sigCaption: {
    fontSize: 8,
    marginTop: 2,
    color: "#374151",
  },
  textAreaBox: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#111827",
    padding: 8,
    minHeight: 115,
    lineHeight: 1.45,
  },
  footer: {
    position: "absolute",
    bottom: 14,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: "#9ca3af",
    paddingTop: 4,
    fontSize: 7.5,
    color: "#4b5563",
  },
});

function safeFormatDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return format(parseISO(iso), "MMMM d, yyyy");
  } catch {
    return iso;
  }
}

export function OriginalReportPdf({ report }: { report: WeeklyReportFull }) {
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
          <View style={styles.draftBanner}>
            <Text>
              STATUS: {report.status.toUpperCase()} — UNAPPROVED PREVIEW COPY (v
              {report.version})
            </Text>
          </View>
        )}

        {/* Branding Header */}
        <View style={styles.headerRow}>
          <View style={styles.logoBox}>
            {report.church_logo_url ? (
              <Image src={report.church_logo_url} style={styles.logoImage} />
            ) : (
              <Text style={styles.logoFallbackText}>LIFAN</Text>
            )}
          </View>
          <View style={styles.headerCenter}>
            <Text style={styles.churchName}>{report.church_name}</Text>
            {report.church_branch && (
              <Text style={styles.churchBranch}>{report.church_branch}</Text>
            )}
            {report.church_address && (
              <Text style={styles.churchAddress}>{report.church_address}</Text>
            )}
          </View>
        </View>

        <View style={styles.docTitleBox}>
          <Text style={styles.docTitle}>
            Church Activities Record — Weekly Report
          </Text>
          <Text style={styles.refText}>
            REF: {report.report_ref} (v{report.version})
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Text>
            <Text style={styles.bold}>Week Description: </Text>
            {report.reporting_period}
          </Text>
          <Text>
            <Text style={styles.bold}>Service Date: </Text>
            {safeFormatDate(report.service_date)}
          </Text>
        </View>

        {/* Attendance */}
        <Text style={styles.sectionHeader}>1. Attendance</Text>
        <View style={styles.table}>
          <View style={styles.trHeader}>
            <Text style={[styles.td, styles.center, { flex: 1 }]}>Men</Text>
            <Text style={[styles.td, styles.center, { flex: 1 }]}>Women</Text>
            <Text style={[styles.td, styles.center, { flex: 1 }]}>Boys</Text>
            <Text style={[styles.td, styles.center, { flex: 1 }]}>Girls</Text>
            <Text style={[styles.td, styles.center, { flex: 1.2 }]}>
              Total Attendance
            </Text>
            <Text style={[styles.td, styles.center, { flex: 1.2 }]}>
              First-Timers
            </Text>
            <Text style={[styles.tdLast, styles.center, { flex: 1.2 }]}>
              Married Couples*
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.td, styles.center, { flex: 1 }]}>
              {report.men}
            </Text>
            <Text style={[styles.td, styles.center, { flex: 1 }]}>
              {report.women}
            </Text>
            <Text style={[styles.td, styles.center, { flex: 1 }]}>
              {report.boys}
            </Text>
            <Text style={[styles.td, styles.center, { flex: 1 }]}>
              {report.girls}
            </Text>
            <Text
              style={[styles.td, styles.center, styles.bold, { flex: 1.2 }]}
            >
              {report.total_attendance}
            </Text>
            <Text style={[styles.td, styles.center, { flex: 1.2 }]}>
              {report.first_time_worshippers}
            </Text>
            <Text style={[styles.tdLast, styles.center, { flex: 1.2 }]}>
              {report.married_couples}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 7.5, color: "#4b5563", marginTop: 2 }}>
          *Married Couples are recorded separately and not added again to Total
          Attendance.
        </Text>

        {/* Message */}
        <Text style={styles.sectionHeader}>2. Message</Text>
        <View style={styles.gridBox}>
          <View style={styles.fieldLine}>
            <Text style={styles.fieldLabel}>Sunday School Teacher:</Text>
            <Text style={styles.fieldValue}>
              {report.sunday_school_teacher || "—"}
            </Text>
          </View>
          <View style={styles.fieldLine}>
            <Text style={styles.fieldLabel}>Preacher Name:</Text>
            <Text style={styles.fieldValue}>{report.preacher_name || "—"}</Text>
          </View>
          <View style={styles.fieldLine}>
            <Text style={styles.fieldLabel}>Sermon Theme:</Text>
            <Text style={styles.fieldValue}>{report.sermon_theme || "—"}</Text>
          </View>
          <View style={[styles.fieldLine, { marginBottom: 0 }]}>
            <Text style={styles.fieldLabel}>Scripture Text:</Text>
            <Text style={styles.fieldValue}>{report.scripture_text || "—"}</Text>
          </View>
        </View>

        {/* Financial Report (Offerings) */}
        <Text style={styles.sectionHeader}>3. Financial Report (Offerings)</Text>
        <View style={styles.table}>
          <View style={styles.trHeader}>
            <Text style={[styles.td, { flex: 3 }]}>Category</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>LRD</Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>USD</Text>
          </View>
          {report.offerings.map((o, idx) => (
            <View key={idx} style={styles.tr}>
              <Text style={[styles.td, { flex: 3 }]}>{o.category_name}</Text>
              <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
                {formatLRD(o.amount_lrd)}
              </Text>
              <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
                {formatUSD(o.amount_usd)}
              </Text>
            </View>
          ))}
          <View style={styles.trTotal}>
            <Text style={[styles.td, { flex: 3 }]}>Total Offerings</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.offerings_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.offerings_usd)}
            </Text>
          </View>
        </View>

        {/* Tithe Payment */}
        <Text style={styles.sectionHeader}>
          4. Tithe Payment ({report.tithes.length} Entries)
        </Text>
        <View style={styles.table}>
          <View style={styles.trHeader}>
            <Text style={[styles.td, styles.center, { width: 28 }]}>No.</Text>
            <Text style={[styles.td, { flex: 3 }]}>Contributor&apos;s Name</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>LRD</Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>USD</Text>
          </View>
          {report.tithes.length === 0 ? (
            <View style={styles.tr}>
              <Text style={[styles.tdLast, { flex: 1, color: "#6b7280" }]}>
                No tithe entries recorded for this week.
              </Text>
            </View>
          ) : (
            report.tithes.map((t, idx) => (
              <View key={idx} style={styles.tr} wrap={false}>
                <Text style={[styles.td, styles.center, { width: 28 }]}>
                  {idx + 1}
                </Text>
                <Text style={[styles.td, { flex: 3 }]}>
                  {t.contributor_name}
                </Text>
                <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
                  {formatLRD(t.amount_lrd)}
                </Text>
                <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
                  {formatUSD(t.amount_usd)}
                </Text>
              </View>
            ))
          )}
          <View style={styles.trTotal}>
            <Text style={[styles.td, { width: 28 }]} />
            <Text style={[styles.td, { flex: 3 }]}>Total Tithes</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.tithes_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.tithes_usd)}
            </Text>
          </View>
        </View>

        {/* Deduction List */}
        <Text style={styles.sectionHeader}>5. Deduction List</Text>
        <View style={styles.gridBox} wrap={false}>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text>
                <Text style={styles.bold}>Children Dedicated: </Text>
                {report.children_dedicated_count}
              </Text>
              <Text style={{ marginTop: 2 }}>
                <Text style={styles.bold}>Persons Rededicated: </Text>
                {report.persons_rededicated_count}
              </Text>
              <Text style={{ marginTop: 4, fontFamily: "Times-Bold" }}>
                Names of Children Dedicated:
              </Text>
              <Text style={{ fontSize: 8.5, marginTop: 1 }}>
                {report.dedicated_names.length > 0
                  ? report.dedicated_names.join(", ")
                  : "None"}
              </Text>
            </View>
            <View style={styles.col}>
              <Text>
                <Text style={styles.bold}>Persons Saved: </Text>
                {report.persons_saved_count}
              </Text>
              <Text style={{ marginTop: 2 }}>
                <Text style={styles.bold}>Persons Baptized: </Text>
                {report.persons_baptized_count}
              </Text>
              <Text style={{ marginTop: 4, fontFamily: "Times-Bold" }}>
                Names of Persons Baptized:
              </Text>
              <Text style={{ fontSize: 8.5, marginTop: 1 }}>
                {report.baptized_names.length > 0
                  ? report.baptized_names.join(", ")
                  : "None"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {report.church_name} · {report.report_ref}
          </Text>
          <Text>Page 1 of 3 (Original Format)</Text>
        </View>
      </Page>

      {/* ================= PAGE 2 ================= */}
      <Page size="A4" style={styles.page}>
        {!isOfficial && (
          <View style={styles.draftBanner}>
            <Text>
              STATUS: {report.status.toUpperCase()} — UNAPPROVED PREVIEW COPY (v
              {report.version})
            </Text>
          </View>
        )}

        <View style={styles.miniHeader}>
          <Text style={styles.bold}>{report.church_name}</Text>
          <Text>
            {report.report_ref} · {report.reporting_period}
          </Text>
        </View>

        {/* Donations */}
        <Text style={styles.sectionHeader}>
          6. Donations ({report.donations.length} Entries)
        </Text>
        <View style={styles.table}>
          <View style={styles.trHeader}>
            <Text style={[styles.td, styles.center, { width: 26 }]}>No.</Text>
            <Text style={[styles.td, { flex: 2.2 }]}>Donor Name</Text>
            <Text style={[styles.td, { flex: 2 }]}>Purpose</Text>
            <Text style={[styles.td, styles.right, { flex: 1.4 }]}>LRD</Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.4 }]}>USD</Text>
          </View>
          {report.donations.length === 0 ? (
            <View style={styles.tr}>
              <Text style={[styles.tdLast, { flex: 1, color: "#6b7280" }]}>
                No donations recorded for this week.
              </Text>
            </View>
          ) : (
            report.donations.map((d, idx) => (
              <View key={idx} style={styles.tr} wrap={false}>
                <Text style={[styles.td, styles.center, { width: 26 }]}>
                  {idx + 1}
                </Text>
                <Text style={[styles.td, { flex: 2.2 }]}>{d.donor_name}</Text>
                <Text style={[styles.td, { flex: 2 }]}>{d.purpose || "—"}</Text>
                <Text style={[styles.td, styles.right, { flex: 1.4 }]}>
                  {formatLRD(d.amount_lrd)}
                </Text>
                <Text style={[styles.tdLast, styles.right, { flex: 1.4 }]}>
                  {formatUSD(d.amount_usd)}
                </Text>
              </View>
            ))
          )}
          <View style={styles.trTotal}>
            <Text style={[styles.td, { width: 26 }]} />
            <Text style={[styles.td, { flex: 4.2 }]}>Total Donations</Text>
            <Text style={[styles.td, styles.right, { flex: 1.4 }]}>
              {formatLRD(fs.donations_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.4 }]}>
              {formatUSD(fs.donations_usd)}
            </Text>
          </View>
        </View>

        {/* Expenditure */}
        <Text style={styles.sectionHeader}>
          7. Expenditure ({report.expenditures.length} Entries)
        </Text>
        <View style={styles.table}>
          <View style={styles.trHeader}>
            <Text style={[styles.td, styles.center, { width: 24 }]}>No.</Text>
            <Text style={[styles.td, { flex: 2.8 }]}>Item Description</Text>
            <Text style={[styles.td, styles.right, { width: 34 }]}>Qty</Text>
            <Text style={[styles.td, styles.right, { flex: 1.1 }]}>
              Unit Cost
            </Text>
            <Text style={[styles.td, styles.right, { flex: 1.3 }]}>
              Total LRD
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.3 }]}>
              Total USD
            </Text>
          </View>
          {report.expenditures.length === 0 ? (
            <View style={styles.tr}>
              <Text style={[styles.tdLast, { flex: 1, color: "#6b7280" }]}>
                No expenditure recorded for this week.
              </Text>
            </View>
          ) : (
            report.expenditures.map((ex, idx) => (
              <View key={idx} style={styles.tr} wrap={false}>
                <Text style={[styles.td, styles.center, { width: 24 }]}>
                  {idx + 1}
                </Text>
                <Text style={[styles.td, { flex: 2.8 }]}>
                  {ex.item_description}
                </Text>
                <Text style={[styles.td, styles.right, { width: 34 }]}>
                  {ex.quantity}
                </Text>
                <Text style={[styles.td, styles.right, { flex: 1.1 }]}>
                  {ex.unit_cost.toFixed(2)}
                </Text>
                <Text style={[styles.td, styles.right, { flex: 1.3 }]}>
                  {formatLRD(ex.total_lrd)}
                </Text>
                <Text style={[styles.tdLast, styles.right, { flex: 1.3 }]}>
                  {formatUSD(ex.total_usd)}
                </Text>
              </View>
            ))
          )}
          <View style={styles.trTotal}>
            <Text style={[styles.td, { width: 24 }]} />
            <Text style={[styles.td, { flex: 3.9 }]}>Total Expenditure</Text>
            <Text style={[styles.td, styles.right, { width: 34 }]} />
            <Text style={[styles.td, styles.right, { flex: 1.3 }]}>
              {formatLRD(fs.total_expenditure_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.3 }]}>
              {formatUSD(fs.total_expenditure_usd)}
            </Text>
          </View>
        </View>

        {/* Financial Summary */}
        <Text style={styles.sectionHeader}>8. Financial Summary</Text>
        <View style={styles.table} wrap={false}>
          <View style={styles.trHeader}>
            <Text style={[styles.td, { flex: 3 }]}>Summary Category</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>LRD</Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>USD</Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.td, { flex: 3 }]}>Total Offerings</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.offerings_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.offerings_usd)}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.td, { flex: 3 }]}>Total Tithes</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.tithes_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.tithes_usd)}
            </Text>
          </View>
          <View style={styles.trTotal}>
            <Text style={[styles.td, { flex: 3 }]}>
              Grand Total (Offerings + Tithes)
            </Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.grand_total_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.grand_total_usd)}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.td, { flex: 3 }]}>Donations (Separate)</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.donations_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.donations_usd)}
            </Text>
          </View>
          <View style={styles.trTotal}>
            <Text style={[styles.td, { flex: 3 }]}>
              Total Income (Offerings + Tithes + Donations)
            </Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.total_income_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.total_income_usd)}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.td, { flex: 3 }]}>Total Expenditure</Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.total_expenditure_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.total_expenditure_usd)}
            </Text>
          </View>
          <View style={[styles.trTotal, { backgroundColor: "#e5e7eb" }]}>
            <Text style={[styles.td, { flex: 3 }]}>
              Balance (Total Income - Total Expenditure)
            </Text>
            <Text style={[styles.td, styles.right, { flex: 1.5 }]}>
              {formatLRD(fs.balance_lrd)}
            </Text>
            <Text style={[styles.tdLast, styles.right, { flex: 1.5 }]}>
              {formatUSD(fs.balance_usd)}
            </Text>
          </View>
        </View>

        {/* Received / Deposited By */}
        <View style={styles.signatureBlock} wrap={false}>
          <Text style={styles.bold}>RECEIVED / DEPOSITED BY</Text>
          <View style={styles.sigRow}>
            <View style={styles.sigItem}>
              <Text style={styles.sigLine}>
                {report.received_deposited_by || ""}
              </Text>
              <Text style={styles.sigCaption}>Full Name</Text>
            </View>
            <View style={styles.sigItem}>
              <Text style={styles.sigLine}>
                {report.received_signature || ""}
              </Text>
              <Text style={styles.sigCaption}>Signature</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {report.church_name} · {report.report_ref}
          </Text>
          <Text>Page 2 of 3 (Original Format)</Text>
        </View>
      </Page>

      {/* ================= PAGE 3 ================= */}
      <Page size="A4" style={styles.page}>
        {!isOfficial && (
          <View style={styles.draftBanner}>
            <Text>
              STATUS: {report.status.toUpperCase()} — UNAPPROVED PREVIEW COPY (v
              {report.version})
            </Text>
          </View>
        )}

        <View style={styles.miniHeader}>
          <Text style={styles.bold}>{report.church_name}</Text>
          <Text>
            {report.report_ref} · {report.reporting_period}
          </Text>
        </View>

        {/* Report Prepared By & Pastoral Approval */}
        <View style={[styles.signatureBlock, { marginTop: 4 }]} wrap={false}>
          <Text style={styles.bold}>REPORT PREPARED BY</Text>
          <View style={styles.sigRow}>
            <View style={styles.sigItem}>
              <Text style={styles.sigLine}>
                {report.prepared_by_name || report.prepared_by_profile_name}
              </Text>
              <Text style={styles.sigCaption}>Secretary / Preparer Name</Text>
            </View>
            <View style={styles.sigItem}>
              <Text style={styles.sigLine}>
                {report.prepared_signature || ""}
              </Text>
              <Text style={styles.sigCaption}>Signature</Text>
            </View>
          </View>

          <Text style={[styles.bold, { marginTop: 14 }]}>
            PASTORAL REVIEW &amp; APPROVAL
          </Text>
          <View style={styles.sigRow}>
            <View style={styles.sigItem}>
              <Text style={styles.sigLine}>
                {isOfficial
                  ? report.reviewed_by_profile_name || "Authorized Approver"
                  : "Pending Approval"}
              </Text>
              <Text style={styles.sigCaption}>Approved By (Pastor)</Text>
            </View>
            <View style={styles.sigItem}>
              <Text style={styles.sigLine}>
                {isOfficial ? safeFormatDate(report.reviewed_at) : "—"}
              </Text>
              <Text style={styles.sigCaption}>Approval Date</Text>
            </View>
          </View>
        </View>

        {/* Comments */}
        <Text style={[styles.sectionHeader, { marginTop: 14 }]}>
          9. Comments
        </Text>
        <View style={styles.textAreaBox}>
          <Text>{report.comments || "No comments recorded for this week."}</Text>
        </View>

        {/* Activities During the Week */}
        <Text style={[styles.sectionHeader, { marginTop: 14 }]}>
          10. Activities During the Week
        </Text>
        <View style={[styles.textAreaBox, { minHeight: 190 }]}>
          <Text>
            {report.activities_during_week ||
              "No weekly activities recorded for this reporting period."}
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {report.church_name} · {report.report_ref}
          </Text>
          <Text>Page 3 of 3 (Original Format)</Text>
        </View>
      </Page>
    </Document>
  );
}