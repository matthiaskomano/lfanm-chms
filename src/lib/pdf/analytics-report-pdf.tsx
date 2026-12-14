import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatLRD, formatUSD } from "@/lib/format";
import type { AnalyticsBundle } from "@/lib/analytics/queries";

const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#0f172a",
  },
  banner: {
    backgroundColor: "#0f172a",
    padding: 14,
    borderRadius: 6,
    marginBottom: 14,
  },
  title: {
    fontFamily: "Helvetica-Bold",
    fontSize: 14,
    color: "#ffffff",
  },
  sub: {
    fontSize: 8.5,
    color: "#6ee7b7",
    marginTop: 2,
  },
  period: {
    fontSize: 8,
    color: "#cbd5e1",
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    color: "#047857",
    textTransform: "uppercase",
    marginTop: 12,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 3,
  },
  grid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  box: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 4,
    padding: 8,
    backgroundColor: "#f8fafc",
  },
  boxLabel: {
    fontSize: 7.5,
    color: "#64748b",
  },
  boxVal: {
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
    marginTop: 2,
  },
  table: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 4,
    overflow: "hidden",
  },
  th: {
    flexDirection: "row",
    backgroundColor: "#0f172a",
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    padding: 6,
    fontSize: 8,
  },
  tr: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: "#e2e8f0",
    padding: 5.5,
  },
  totalRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#0f172a",
    backgroundColor: "#ecfdf5",
    padding: 6,
    fontFamily: "Helvetica-Bold",
    color: "#047857",
  },
  right: {
    textAlign: "right",
  },
  footer: {
    position: "absolute",
    bottom: 16,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: "#64748b",
  },
});

export function AnalyticsReportPdf({ data }: { data: AnalyticsBundle }) {
  const f = data.finance;
  const a = data.attendance;
  const m = data.membership;
  const p = data.pastoral;

  return (
    <Document title={`Church Analytics Report (${data.startDate} to ${data.endDate})`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.banner}>
          <Text style={styles.title}>{data.churchName}</Text>
          {data.churchBranch && <Text style={styles.sub}>{data.churchBranch}</Text>}
          <Text style={styles.period}>
            Executive Ministry &amp; Financial Report · Period: {data.startDate} to{" "}
            {data.endDate}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>1. Membership Summary</Text>
        <View style={styles.grid}>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Total Members</Text>
            <Text style={styles.boxVal}>{m.total}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Active Members</Text>
            <Text style={styles.boxVal}>{m.active}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>New In Period</Text>
            <Text style={styles.boxVal}>{m.newInPeriod}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Male / Female</Text>
            <Text style={styles.boxVal}>
              {m.male} / {m.female}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>2. Attendance Summary</Text>
        <View style={styles.grid}>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Services Logged</Text>
            <Text style={styles.boxVal}>{a.servicesCount}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Total Attendance</Text>
            <Text style={styles.boxVal}>{a.totalAttendance}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Avg / Service</Text>
            <Text style={styles.boxVal}>{a.avgAttendance}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>First-Timers / Couples</Text>
            <Text style={styles.boxVal}>
              {a.firstTimers} / {a.marriedCouples}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          3. Financial Summary (LRD &amp; USD Separate)
        </Text>
        <View style={styles.table}>
          <View style={styles.th}>
            <Text style={{ flex: 3 }}>Financial Category</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>LRD</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>USD</Text>
          </View>
          <View style={styles.tr}>
            <Text style={{ flex: 3 }}>Offerings</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(f.offeringsLrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(f.offeringsUsd)}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={{ flex: 3 }}>Tithes</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(f.tithesLrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(f.tithesUsd)}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={{ flex: 3 }}>Donations</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(f.donationsLrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(f.donationsUsd)}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={{ flex: 3, fontFamily: "Helvetica-Bold" }}>
              Total Income
            </Text>
            <Text
              style={[
                styles.right,
                { flex: 1.5, fontFamily: "Helvetica-Bold" },
              ]}
            >
              {formatLRD(f.totalIncomeLrd)}
            </Text>
            <Text
              style={[
                styles.right,
                { flex: 1.5, fontFamily: "Helvetica-Bold" },
              ]}
            >
              {formatUSD(f.totalIncomeUsd)}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={{ flex: 3, color: "#b91c1c" }}>Total Expenditure</Text>
            <Text style={[styles.right, { flex: 1.5, color: "#b91c1c" }]}>
              {formatLRD(f.expenditureLrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5, color: "#b91c1c" }]}>
              {formatUSD(f.expenditureUsd)}
            </Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={{ flex: 3 }}>Net Financial Balance</Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatLRD(f.balanceLrd)}
            </Text>
            <Text style={[styles.right, { flex: 1.5 }]}>
              {formatUSD(f.balanceUsd)}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>4. Pastoral Milestones &amp; Operations</Text>
        <View style={styles.grid}>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Baptisms</Text>
            <Text style={styles.boxVal}>{p.baptisms}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Dedications</Text>
            <Text style={styles.boxVal}>{p.dedications}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Salvations / Converts</Text>
            <Text style={styles.boxVal}>{p.salvations + p.newConverts}</Text>
          </View>
          <View style={styles.box}>
            <Text style={styles.boxLabel}>Approved Reports</Text>
            <Text style={styles.boxVal}>{data.general.approvedReportsCount}</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {data.churchName} · Generated from live PostgreSQL records
          </Text>
          <Text>
            Period: {data.startDate} to {data.endDate}
          </Text>
        </View>
      </Page>
    </Document>
  );
}