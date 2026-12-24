import React from "react";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { formatLRD, formatUSD } from "@/lib/format";
import type { WeeklyReportFull } from "@/types/weekly-report";

const BORDER = "#111827";
const HEADER_BG = "#d1d5db";

const styles = StyleSheet.create({
  page: {
    paddingTop: 22,
    paddingBottom: 22,
    paddingHorizontal: 26,
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: "#111827",
  },
  draftBanner: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#d97706",
    paddingVertical: 2,
    paddingHorizontal: 6,
    marginBottom: 6,
    textAlign: "center",
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: "#92400e",
  },
  /* Header */
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  logoWrap: {
    width: 68,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  logoImage: {
    width: 64,
    height: 52,
    objectFit: "contain",
  },
  logoFallback: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
    paddingRight: 24,
  },
  churchName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 16,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  churchSub: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    textTransform: "uppercase",
    marginTop: 1,
    textAlign: "center",
  },
  recordTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 6,
  },
  weekDescRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "flex-end",
    marginBottom: 6,
  },
  weekDescLabel: {
    fontSize: 9,
    marginRight: 4,
  },
  weekDescLine: {
    width: 175,
    borderBottomWidth: 0.75,
    borderBottomColor: BORDER,
    fontSize: 8.5,
    paddingBottom: 1,
    paddingHorizontal: 3,
  },
  sectionLabel: {
    fontSize: 8.5,
    marginBottom: 2,
    marginLeft: 14,
  },
  /* Generic Table */
  table: {
    borderTopWidth: 0.75,
    borderLeftWidth: 0.75,
    borderColor: BORDER,
  },
  row: {
    flexDirection: "row",
  },
  cell: {
    borderRightWidth: 0.75,
    borderBottomWidth: 0.75,
    borderColor: BORDER,
    paddingHorizontal: 3,
    paddingVertical: 2,
    justifyContent: "center",
  },
  headerCell: {
    backgroundColor: HEADER_BG,
    fontFamily: "Helvetica-Bold",
  },
  center: {
    textAlign: "center",
  },
  right: {
    textAlign: "right",
  },
  bold: {
    fontFamily: "Helvetica-Bold",
  },
  underline: {
    textDecoration: "underline",
  },
  /* Message Block */
  messageBlock: {
    marginTop: 8,
    marginBottom: 8,
    paddingLeft: 14,
  },
  messageTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    textDecoration: "underline",
    marginBottom: 3,
  },
  messageLine: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 3,
  },
  messageLabel: {
    fontSize: 8.5,
    marginRight: 4,
  },
  messageValue: {
    flex: 1,
    borderBottomWidth: 0.75,
    borderBottomColor: BORDER,
    fontSize: 8.5,
    paddingBottom: 1,
    paddingHorizontal: 3,
    minHeight: 11,
  },
  /* Page 1 Bottom Split: Tithes + Deduction List */
  bottomSplit: {
    flexDirection: "row",
    marginTop: 8,
    gap: 12,
  },
  titheCol: {
    width: "57%",
  },
  deductionCol: {
    width: "41%",
    borderWidth: 1.25,
    borderColor: BORDER,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginTop: 11,
  },
  deductionTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    textDecoration: "underline",
    marginBottom: 4,
  },
  deductionRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 3,
  },
  deductionLineVal: {
    flex: 1,
    borderBottomWidth: 0.75,
    borderBottomColor: BORDER,
    textAlign: "center",
    fontSize: 8,
    paddingBottom: 0.5,
    marginLeft: 3,
  },
  deductionSubTitle: {
    fontSize: 8.5,
    marginTop: 6,
    marginBottom: 3,
  },
  deductionSubTitleBold: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    textDecoration: "underline",
    marginTop: 5,
    marginBottom: 3,
  },
  numberedLineRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 2.5,
    paddingLeft: 12,
  },
  numberedLineNum: {
    width: 16,
    fontSize: 7.5,
  },
  numberedLineVal: {
    flex: 1,
    borderBottomWidth: 0.6,
    borderBottomColor: BORDER,
    fontSize: 7.5,
    paddingBottom: 0.5,
    minHeight: 9.5,
  },
  /* Page 2 Headings & Summary */
  page2Heading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
    textDecoration: "underline",
    marginLeft: 36,
    marginBottom: 4,
  },
  summaryWrap: {
    marginTop: 16,
  },
  summaryHeaderRow: {
    flexDirection: "row",
  },
  summarySpacer: {
    flex: 1,
  },
  summaryCurrHeader: {
    width: 84,
    backgroundColor: HEADER_BG,
    borderTopWidth: 0.75,
    borderLeftWidth: 0.75,
    borderRightWidth: 0.75,
    borderColor: BORDER,
    paddingVertical: 2.5,
    textAlign: "center",
    fontSize: 8.5,
  },
  summaryCurrHeaderRight: {
    width: 84,
    backgroundColor: HEADER_BG,
    borderTopWidth: 0.75,
    borderRightWidth: 0.75,
    borderColor: BORDER,
    paddingVertical: 2.5,
    textAlign: "center",
    fontSize: 8.5,
  },
  /* Page 3 Boxes */
  preparedBox: {
    borderWidth: 0.75,
    borderColor: BORDER,
    marginBottom: 12,
  },
  preparedTopStrip: {
    height: 12,
    borderBottomWidth: 0.75,
    borderBottomColor: BORDER,
  },
  preparedBody: {
    paddingHorizontal: 6,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "flex-end",
  },
  commentsBox: {
    flexDirection: "row",
    borderWidth: 0.75,
    borderColor: BORDER,
    minHeight: 110,
  },
  commentsColLeft: {
    flex: 1,
    borderRightWidth: 0.75,
    borderRightColor: BORDER,
    padding: 6,
  },
  commentsColRight: {
    flex: 1,
    padding: 6,
  },
  commentsHeading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    textDecoration: "underline",
    textAlign: "center",
    marginBottom: 6,
  },
});

function fmtNum(val: number | undefined | null, currency: "LRD" | "USD"): string {
  if (!val || val === 0) return "";
  return currency === "LRD" ? formatLRD(val) : formatUSD(val);
}

function fmtTotal(val: number | undefined | null, currency: "LRD" | "USD"): string {
  const num = val ?? 0;
  return currency === "LRD" ? formatLRD(num) : formatUSD(num);
}

function bucketOfferings(offerings: WeeklyReportFull["offerings"]) {
  const buckets = {
    sundaySchool: { lrd: 0, usd: 0 },
    main: { lrd: 0, usd: 0 },
    choir: { lrd: 0, usd: 0 },
    building: { lrd: 0, usd: 0 },
    ushers: { lrd: 0, usd: 0 },
    other: { lrd: 0, usd: 0 },
  };

  for (const o of offerings) {
    const name = (o.category_name || "").toLowerCase();
    const lrd = Number(o.amount_lrd || 0);
    const usd = Number(o.amount_usd || 0);

    if (name.includes("sunday")) {
      buckets.sundaySchool.lrd += lrd;
      buckets.sundaySchool.usd += usd;
    } else if (name.includes("main")) {
      buckets.main.lrd += lrd;
      buckets.main.usd += usd;
    } else if (name.includes("choir")) {
      buckets.choir.lrd += lrd;
      buckets.choir.usd += usd;
    } else if (name.includes("building")) {
      buckets.building.lrd += lrd;
      buckets.building.usd += usd;
    } else if (name.includes("usher")) {
      buckets.ushers.lrd += lrd;
      buckets.ushers.usd += usd;
    } else {
      buckets.other.lrd += lrd;
      buckets.other.usd += usd;
    }
  }

  return buckets;
}

export function OriginalReportPdf({ report }: { report: WeeklyReportFull }) {
  const fs = report.financial_summary;
  const isOfficial = report.status === "approved";
  const ob = bucketOfferings(report.offerings);

  const titheRowCount = Math.max(25, report.tithes.length);
  const titheRows = Array.from({ length: titheRowCount }, (_, i) => report.tithes[i] ?? null);

  const dedicatedRows = Array.from({ length: 4 }, (_, i) => report.dedicated_names[i] ?? "");
  const baptizedRows = Array.from({ length: 13 }, (_, i) => report.baptized_names[i] ?? "");

  const donationRowCount = Math.max(13, report.donations.length);
  const donationRows = Array.from({ length: donationRowCount }, (_, i) => report.donations[i] ?? null);

  const expenditureRowCount = Math.max(15, report.expenditures.length);
  const expenditureRows = Array.from(
    { length: expenditureRowCount },
    (_, i) => report.expenditures[i] ?? null
  );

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

        {/* Official Header */}
        <View style={styles.headerRow}>
          <View style={styles.logoWrap}>
            {report.church_logo_url ? (
              <Image src={report.church_logo_url} style={styles.logoImage} />
            ) : (
              <Text style={styles.logoFallback}>LIFAN</Text>
            )}
          </View>
          <View style={styles.headerCenter}>
            <Text style={styles.churchName}>
              {report.church_name || "LIFE FOR ALL NATIONS MINISTRY"}
            </Text>
            <Text style={styles.churchSub}>
              {report.church_branch || "WORD OF LIFE VICTORY CENTER"}
            </Text>
            <Text style={styles.churchSub}>
              {report.church_address ||
                "THE CENTER OF TESTIMONY, GBATU'S QUARTER\nGANTA, NIMBA COUNTY-LIBERIA"}
            </Text>
          </View>
        </View>

        <Text style={styles.recordTitle}>Church Activities Record</Text>

        {/* Week Description */}
        <View style={styles.weekDescRow}>
          <Text style={styles.weekDescLabel}>Week Description:</Text>
          <Text style={styles.weekDescLine}>
            {report.reporting_period || ""}
          </Text>
        </View>

        {/* Attendance Table */}
        <Text style={styles.sectionLabel}>Attendance</Text>
        <View style={styles.table}>
          <View style={styles.row}>
            <View style={[styles.cell, styles.headerCell, { flex: 1, minHeight: 26 }]}>
              <Text style={styles.center}>Men</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 1, minHeight: 26 }]}>
              <Text style={styles.center}>Women</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 1, minHeight: 26 }]}>
              <Text style={styles.center}>Boys</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 1, minHeight: 26 }]}>
              <Text style={styles.center}>Girls</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 1.35, minHeight: 26 }]}>
              <Text style={styles.center}>First Time{"\n"}Worshipers</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 1.15, minHeight: 26 }]}>
              <Text style={styles.center}>Married{"\n"}couple</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 1.3, minHeight: 26 }]}>
              <Text style={styles.center}>Total{"\n"}Attendance</Text>
            </View>
          </View>
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1, minHeight: 16 }]}>
              <Text style={styles.center}>{report.men ?? 0}</Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 16 }]}>
              <Text style={styles.center}>{report.women ?? 0}</Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 16 }]}>
              <Text style={styles.center}>{report.boys ?? 0}</Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 16 }]}>
              <Text style={styles.center}>{report.girls ?? 0}</Text>
            </View>
            <View style={[styles.cell, { flex: 1.35, minHeight: 16 }]}>
              <Text style={styles.center}>
                {report.first_time_worshippers ?? 0}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1.15, minHeight: 16 }]}>
              <Text style={styles.center}>{report.married_couples ?? 0}</Text>
            </View>
            <View style={[styles.cell, { flex: 1.3, minHeight: 16 }]}>
              <Text style={[styles.center, styles.bold]}>
                {report.total_attendance ?? 0}
              </Text>
            </View>
          </View>
        </View>

        {/* Message Section */}
        <View style={styles.messageBlock}>
          <Text style={styles.messageTitle}>Message</Text>
          <View style={styles.messageLine}>
            <Text style={styles.messageLabel}>Sunday school Teacher:</Text>
            <Text style={styles.messageValue}>
              {report.sunday_school_teacher || ""}
            </Text>
          </View>
          <View style={styles.messageLine}>
            <Text style={styles.messageLabel}>Preacher Name:</Text>
            <Text style={styles.messageValue}>{report.preacher_name || ""}</Text>
          </View>
          <View style={styles.messageLine}>
            <Text style={styles.messageLabel}>Theme:</Text>
            <Text style={styles.messageValue}>{report.sermon_theme || ""}</Text>
          </View>
          <View style={styles.messageLine}>
            <Text style={styles.messageLabel}>Scripture Text:</Text>
            <Text style={styles.messageValue}>
              {report.scripture_text || ""}
            </Text>
          </View>
        </View>

        {/* Financial Report (14-Column Grouped Table) */}
        <Text style={styles.sectionLabel}>Financial Report</Text>
        <View style={styles.table}>
          {/* Header Grid */}
          <View style={styles.row}>
            {/* Sunday School offering */}
            <View style={{ flex: 2 }}>
              <View style={[styles.cell, styles.headerCell, { minHeight: 22 }]}>
                <Text style={[styles.center, { fontSize: 6.5 }]}>
                  Sunday School offering
                </Text>
              </View>
              <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={[styles.center, { fontSize: 6.5 }]}>LRD</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={[styles.center, { fontSize: 6.5 }]}>USD</Text>
                </View>
              </View>
            </View>

            {/* Main offering */}
            <View style={{ flex: 2 }}>
              <View style={[styles.cell, styles.headerCell, { minHeight: 22 }]}>
                <Text style={[styles.center, { fontSize: 6.5 }]}>
                  Main offering
                </Text>
              </View>
              <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={[styles.center, { fontSize: 6.5 }]}>LRD</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={[styles.center, { fontSize: 6.5 }]}>USD</Text>
                </View>
              </View>
            </View>

            {/* Other offerings / Programs */}
            <View style={{ flex: 8 }}>
              <View style={[styles.cell, styles.headerCell, { minHeight: 11 }]}>
                <Text style={[styles.center, { fontSize: 6.5 }]}>
                  Other offerings/ Programs
                </Text>
              </View>
              <View style={styles.row}>
                <View style={{ flex: 2 }}>
                  <View style={[styles.cell, styles.headerCell, { minHeight: 11 }]}>
                    <Text style={[styles.center, { fontSize: 6.5 }]}>Choir</Text>
                  </View>
                  <View style={styles.row}>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 6.5 }]}>LRD</Text>
                    </View>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 6.5 }]}>USD</Text>
                    </View>
                  </View>
                </View>
                <View style={{ flex: 2 }}>
                  <View style={[styles.cell, styles.headerCell, { minHeight: 11 }]}>
                    <Text style={[styles.center, { fontSize: 6 }]}>
                      Building Project
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 6.5 }]}>LRD</Text>
                    </View>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 6.5 }]}>USD</Text>
                    </View>
                  </View>
                </View>
                <View style={{ flex: 2 }}>
                  <View style={[styles.cell, styles.headerCell, { minHeight: 11 }]}>
                    <Text style={[styles.center, { fontSize: 6.5 }]}>Ushers</Text>
                  </View>
                  <View style={styles.row}>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 6.5 }]}>LRD</Text>
                    </View>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 6.5 }]}>USD</Text>
                    </View>
                  </View>
                </View>
                <View style={{ flex: 2 }}>
                  <View style={[styles.cell, styles.headerCell, { minHeight: 11 }]}>
                    <Text style={[styles.center, { fontSize: 6 }]}>
                      Other programs
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 6.5 }]}>LRD</Text>
                    </View>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 6.5 }]}>USD</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Total */}
            <View style={{ flex: 2 }}>
              <View style={[styles.cell, styles.headerCell, { minHeight: 22 }]}>
                <Text style={[styles.center, { fontSize: 6.5 }]}>Total</Text>
              </View>
              <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={[styles.center, { fontSize: 6.5 }]}>LRD</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={[styles.center, { fontSize: 6.5 }]}>USD</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Financial Report Data Row */}
          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.sundaySchool.lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.sundaySchool.usd, "USD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.main.lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.main.usd, "USD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.choir.lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.choir.usd, "USD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.building.lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.building.usd, "USD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.ushers.lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.ushers.usd, "USD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.other.lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, { fontSize: 6.5 }]}>
                {fmtNum(ob.other.usd, "USD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, styles.bold, { fontSize: 6.5 }]}>
                {fmtTotal(fs.offerings_lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, { flex: 1, minHeight: 18 }]}>
              <Text style={[styles.center, styles.bold, { fontSize: 6.5 }]}>
                {fmtTotal(fs.offerings_usd, "USD")}
              </Text>
            </View>
          </View>
        </View>

        {/* Bottom Split: Tithe Payment (Left) + Deduction List (Right) */}
        <View style={styles.bottomSplit}>
          {/* Left: Tithe Payment */}
          <View style={styles.titheCol}>
            <Text style={styles.sectionLabel}>Tithe Payment</Text>
            <View style={styles.table}>
              <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell, { width: 24 }]}>
                  <Text style={[styles.center, { fontSize: 7.5 }]}>No.</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={[styles.center, { fontSize: 7.5 }]}>Name</Text>
                </View>
                <View style={{ width: 96 }}>
                  <View style={[styles.cell, styles.headerCell]}>
                    <Text style={[styles.center, { fontSize: 7.5 }]}>Amount</Text>
                  </View>
                  <View style={styles.row}>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 7 }]}>LRD</Text>
                    </View>
                    <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                      <Text style={[styles.center, { fontSize: 7 }]}>USD</Text>
                    </View>
                  </View>
                </View>
              </View>

              {titheRows.map((t, idx) => (
                <View key={idx} style={styles.row}>
                  <View style={[styles.cell, styles.headerCell, { width: 24, paddingVertical: 1.5 }]}>
                    <Text style={[styles.center, { fontSize: 7 }]}>
                      {idx + 1}.
                    </Text>
                  </View>
                  <View style={[styles.cell, { flex: 1, paddingVertical: 1.5 }]}>
                    <Text style={{ fontSize: 7 }}>
                      {t?.contributor_name || ""}
                    </Text>
                  </View>
                  <View style={[styles.cell, { width: 48, paddingVertical: 1.5 }]}>
                    <Text style={[styles.right, { fontSize: 7 }]}>
                      {t ? fmtNum(t.amount_lrd, "LRD") : ""}
                    </Text>
                  </View>
                  <View style={[styles.cell, { width: 48, paddingVertical: 1.5 }]}>
                    <Text style={[styles.right, { fontSize: 7 }]}>
                      {t ? fmtNum(t.amount_usd, "USD") : ""}
                    </Text>
                  </View>
                </View>
              ))}

              <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={[styles.center, { fontSize: 8 }]}>Total</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { width: 48 }]}>
                  <Text style={[styles.right, { fontSize: 7 }]}>
                    {fmtTotal(fs.tithes_lrd, "LRD")}
                  </Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { width: 48 }]}>
                  <Text style={[styles.right, { fontSize: 7 }]}>
                    {fmtTotal(fs.tithes_usd, "USD")}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Right: Deduction List */}
          <View style={styles.deductionCol}>
            <Text style={styles.deductionTitle}>Deduction List</Text>

            <View style={styles.deductionRow}>
              <Text style={{ fontSize: 8 }}>Number of Children dedicated</Text>
              <Text style={styles.deductionLineVal}>
                {report.children_dedicated_count || ""}
              </Text>
            </View>
            <View style={styles.deductionRow}>
              <Text style={{ fontSize: 8 }}>Number of persons Rededicated</Text>
              <Text style={styles.deductionLineVal}>
                {report.persons_rededicated_count || ""}
              </Text>
            </View>
            <View style={styles.deductionRow}>
              <Text style={{ fontSize: 8 }}>Number of persons saved</Text>
              <Text style={styles.deductionLineVal}>
                {report.persons_saved_count || ""}
              </Text>
            </View>

            <Text style={styles.deductionSubTitle}>
              Name of Children dedicated
            </Text>
            {dedicatedRows.map((name, idx) => (
              <View key={idx} style={styles.numberedLineRow}>
                <Text style={styles.numberedLineNum}>{idx + 1}.</Text>
                <Text style={styles.numberedLineVal}>{name}</Text>
              </View>
            ))}

            <View style={[styles.deductionRow, { marginTop: 6 }]}>
              <Text style={{ fontSize: 8 }}># of Persons baptized</Text>
              <Text style={styles.deductionLineVal}>
                {report.persons_baptized_count || ""}
              </Text>
            </View>

            <Text style={styles.deductionSubTitleBold}>
              NAMES OF PERSONS BAPTIZED
            </Text>
            {baptizedRows.map((name, idx) => (
              <View key={idx} style={styles.numberedLineRow}>
                <Text style={styles.numberedLineNum}>{idx + 1}.</Text>
                <Text style={styles.numberedLineVal}>{name}</Text>
              </View>
            ))}
          </View>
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

        {/* DONATION Table */}
        <Text style={styles.page2Heading}>DONATION</Text>
        <View style={styles.table}>
          <View style={styles.row}>
            <View style={[styles.cell, styles.headerCell, { width: 32 }]}>
              <Text style={styles.center}>No.</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 1.5 }]}>
              <Text style={styles.center}>Name</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 1.1 }]}>
              <Text style={styles.center}>Purpose</Text>
            </View>
            <View style={{ width: 120 }}>
              <View style={[styles.cell, styles.headerCell]}>
                <Text style={styles.center}>Amount</Text>
              </View>
              <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={styles.center}>LRD</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={styles.center}>USD</Text>
                </View>
              </View>
            </View>
          </View>

          {donationRows.map((d, idx) => (
            <View key={idx} style={styles.row}>
              <View style={[styles.cell, styles.headerCell, { width: 32, minHeight: 19 }]}>
                <Text style={styles.center}>{idx + 1}.</Text>
              </View>
              <View style={[styles.cell, { flex: 1.5, minHeight: 19 }]}>
                <Text>{d?.donor_name || ""}</Text>
              </View>
              <View style={[styles.cell, { flex: 1.1, minHeight: 19 }]}>
                <Text>{d?.purpose || ""}</Text>
              </View>
              <View style={[styles.cell, { width: 60, minHeight: 19 }]}>
                <Text style={styles.right}>
                  {d ? fmtNum(d.amount_lrd, "LRD") : ""}
                </Text>
              </View>
              <View style={[styles.cell, { width: 60, minHeight: 19 }]}>
                <Text style={styles.right}>
                  {d ? fmtNum(d.amount_usd, "USD") : ""}
                </Text>
              </View>
            </View>
          ))}

          <View style={styles.row}>
            <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
              <Text style={styles.center}>Total</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { width: 60 }]}>
              <Text style={styles.right}>
                {fmtTotal(fs.donations_lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { width: 60 }]}>
              <Text style={styles.right}>
                {fmtTotal(fs.donations_usd, "USD")}
              </Text>
            </View>
          </View>
        </View>

        {/* Expenditure Table */}
        <Text style={[styles.sectionLabel, { marginTop: 14 }]}>Expenditure</Text>
        <View style={styles.table}>
          <View style={styles.row}>
            <View style={[styles.cell, styles.headerCell, { width: 24 }]}>
              <Text style={styles.center}>#</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { flex: 2.2 }]}>
              <Text style={styles.center}>ITEMS</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { width: 64 }]}>
              <Text style={styles.center}>QTY</Text>
            </View>
            <View style={[styles.cell, styles.headerCell, { width: 68 }]}>
              <Text style={styles.center}>U.COST</Text>
            </View>
            <View style={{ width: 136 }}>
              <View style={[styles.cell, styles.headerCell]}>
                <Text style={styles.center}>TOTAL COST</Text>
              </View>
              <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={styles.center}>LRD</Text>
                </View>
                <View style={[styles.cell, styles.headerCell, { flex: 1 }]}>
                  <Text style={styles.center}>USD</Text>
                </View>
              </View>
            </View>
          </View>

          {expenditureRows.map((ex, idx) => (
            <View key={idx} style={styles.row}>
              <View style={[styles.cell, { width: 24, minHeight: 13.5 }]}>
                <Text style={styles.center}>{idx + 1}.</Text>
              </View>
              <View style={[styles.cell, { flex: 2.2, minHeight: 13.5 }]}>
                <Text style={{ fontSize: 7.5 }}>
                  {ex?.item_description || ""}
                </Text>
              </View>
              <View style={[styles.cell, { width: 64, minHeight: 13.5 }]}>
                <Text style={[styles.center, { fontSize: 7.5 }]}>
                  {ex ? ex.quantity : ""}
                </Text>
              </View>
              <View style={[styles.cell, { width: 68, minHeight: 13.5 }]}>
                <Text style={[styles.right, { fontSize: 7.5 }]}>
                  {ex ? ex.unit_cost.toFixed(2) : ""}
                </Text>
              </View>
              <View style={[styles.cell, { width: 68, minHeight: 13.5 }]}>
                <Text style={[styles.right, { fontSize: 7.5 }]}>
                  {ex ? fmtNum(ex.total_lrd, "LRD") : ""}
                </Text>
              </View>
              <View style={[styles.cell, { width: 68, minHeight: 13.5 }]}>
                <Text style={[styles.right, { fontSize: 7.5 }]}>
                  {ex ? fmtNum(ex.total_usd, "USD") : ""}
                </Text>
              </View>
            </View>
          ))}

          <View style={styles.row}>
            <View style={[styles.cell, { flex: 1 }]}>
              <Text style={[styles.center, styles.bold]}>
                TOTAL EXPENDITURE
              </Text>
            </View>
            <View style={[styles.cell, { width: 68 }]}>
              <Text style={[styles.right, styles.bold]}>
                {fmtTotal(fs.total_expenditure_lrd, "LRD")}
              </Text>
            </View>
            <View style={[styles.cell, { width: 68 }]}>
              <Text style={[styles.right, styles.bold]}>
                {fmtTotal(fs.total_expenditure_usd, "USD")}
              </Text>
            </View>
          </View>
        </View>

        {/* Grand Total, Balance & Received/Deposited By */}
        <View style={styles.summaryWrap}>
          <View style={styles.summaryHeaderRow}>
            <View style={styles.summarySpacer} />
            <Text style={styles.summaryCurrHeader}>LRD</Text>
            <Text style={styles.summaryCurrHeaderRight}>USD</Text>
          </View>
          <View style={styles.table}>
            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}>
                <Text style={styles.bold}>
                  GRAND TOTAL (OFFERINGS + TITHES)-------------------------$
                </Text>
              </View>
              <View style={[styles.cell, { width: 84 }]}>
                <Text style={[styles.right, styles.bold]}>
                  {fmtTotal(fs.grand_total_lrd, "LRD")}
                </Text>
              </View>
              <View style={[styles.cell, { width: 84 }]}>
                <Text style={[styles.right, styles.bold]}>
                  {fmtTotal(fs.grand_total_usd, "USD")}
                </Text>
              </View>
            </View>
            <View style={styles.row}>
              <View style={[styles.cell, { flex: 1 }]}>
                <Text style={styles.bold}>
                  BALANCE (TOTAL INCOME LESS TOTAL EXPENSE)--------------$
                </Text>
              </View>
              <View style={[styles.cell, { width: 84 }]}>
                <Text style={[styles.right, styles.bold]}>
                  {fmtTotal(fs.balance_lrd, "LRD")}
                </Text>
              </View>
              <View style={[styles.cell, { width: 84 }]}>
                <Text style={[styles.right, styles.bold]}>
                  {fmtTotal(fs.balance_usd, "USD")}
                </Text>
              </View>
            </View>
            <View style={styles.row}>
              <View
                style={[
                  styles.cell,
                  {
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "flex-end",
                    paddingTop: 10,
                    paddingBottom: 4,
                  },
                ]}
              >
                <Text style={styles.bold}>RECEIVED /DEPOSITED BY </Text>
                <Text
                  style={{
                    flex: 1,
                    borderBottomWidth: 0.75,
                    borderBottomColor: BORDER,
                    marginHorizontal: 4,
                    paddingBottom: 1,
                  }}
                >
                  {report.received_deposited_by || ""}
                </Text>
                <Text style={styles.bold}> SIGNATURE </Text>
                <Text
                  style={{
                    flex: 1,
                    borderBottomWidth: 0.75,
                    borderBottomColor: BORDER,
                    marginLeft: 4,
                    paddingBottom: 1,
                  }}
                >
                  {report.received_signature || ""}
                </Text>
              </View>
            </View>
          </View>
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

        {/* Report Prepared By Box */}
        <View style={styles.preparedBox}>
          <View style={styles.preparedTopStrip} />
          <View style={styles.preparedBody}>
            <Text style={styles.bold}>REPORT PREPARED BY </Text>
            <Text
              style={{
                flex: 1,
                borderBottomWidth: 0.75,
                borderBottomColor: BORDER,
                marginHorizontal: 4,
                paddingBottom: 1,
              }}
            >
              {report.prepared_by_name || report.prepared_by_profile_name || ""}
            </Text>
            <Text style={styles.bold}> SIGNATURE </Text>
            <Text
              style={{
                flex: 1,
                borderBottomWidth: 0.75,
                borderBottomColor: BORDER,
                marginLeft: 4,
                paddingBottom: 1,
              }}
            >
              {report.prepared_signature || ""}
            </Text>
          </View>
        </View>

        {/* Two-Column Comments & Activities During the Week */}
        <View style={styles.commentsBox}>
          <View style={styles.commentsColLeft}>
            <Text style={styles.commentsHeading}>COMMENTS</Text>
            <Text style={{ lineHeight: 1.4 }}>{report.comments || ""}</Text>
          </View>
          <View style={styles.commentsColRight}>
            <Text style={styles.commentsHeading}>
              ACTIVITIES DURING THE WEEK
            </Text>
            <Text style={{ lineHeight: 1.4 }}>
              {report.activities_during_week || ""}
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}