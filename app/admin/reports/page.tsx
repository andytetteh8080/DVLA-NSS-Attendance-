"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  CalendarDays,
  Clock,
  UserX,
  FileText,
  Mail,
  TrendingUp,
  TrendingDown,
  Building2,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { downloadCsv, downloadXlsx } from "../../utils/export";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

// ─── Brand tokens ─────────────────────────────────────────────────────────────
const C = {
  primaryDark:  "#0f172a",
  primary:      "#16a34a",
  primaryLight: "#86efac",
  outerGreen:   "#475569",
  yellow:       "#eab308",
  golden:       "#facc15",
  cream:        "#f8fafc",
  orange:       "#f97316",
  red:          "#dc2626",
  surface:      "#f8fafc",
  surface2:     "#f1f5f9",
  border:       "#e2e8f0",
};

// ─── Data ─────────────────────────────────────────────────────────────────────
const exportCards = [
  {
    title:   "Daily Summary",
    desc:    "Total present, late, and absent counts per day.",
    icon:    CalendarDays,
    format:  "CSV",
    accent:  C.primary,
    accentBg:"#E8F5E9",
  },
  {
    title:   "Monthly Report",
    desc:    "Full attendance behaviour for a selected month.",
    icon:    FileSpreadsheet,
    format:  "Excel",
    accent:  C.outerGreen,
    accentBg:"#F0F4E8",
  },
  {
    title:   "Late Arrivals",
    desc:    "All employees who checked in after the cut-off time.",
    icon:    Clock,
    format:  "CSV",
    accent:  "#7A5C00",
    accentBg: C.cream,
  },
  {
    title:   "Absence Report",
    desc:    "Employees who did not scan at all on selected days.",
    icon:    UserX,
    format:  "CSV",
    accent:  C.red,
    accentBg:"#FFEBEE",
  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────
function ExportCard({
  title,
  desc,
  icon: Icon,
  format,
  accent,
  accentBg,
  onExport,
}: typeof exportCards[0] & { onExport: () => void }) {
  return (
    <div style={{
      borderRadius: 12, padding: "16px",
      background: "#fff", border: `1px solid ${C.border}`,
      display: "flex", flexDirection: "column", gap: 10,
      transition: "box-shadow 0.15s",
      boxShadow: "none",
    }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = "none")}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = "none")}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 9, flexShrink: 0,
          background: accentBg, display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon size={15} color={accent} strokeWidth={2} />
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.primaryDark }}>{title}</div>
          <div style={{ fontSize: 11, color: C.outerGreen, marginTop: 2, lineHeight: 1.4 }}>{desc}</div>
        </div>
      </div>
      <button onClick={onExport} style={{
        display: "flex", alignItems: "center", gap: 6, alignSelf: "flex-start",
        padding: "6px 13px", borderRadius: 7, cursor: "pointer",
        border: `1px solid ${accent}33`,
        background: accentBg,
        color: accent, fontSize: 11, fontWeight: 700,
        transition: "opacity 0.15s",
      }}>
        <Download size={11} /> Export {format}
      </button>
    </div>
  );
}

function DeptBar({
  name,
  present,
  total,
  trend,
}: {
  name: string;
  present: number;
  total: number;
  trend: number;
}) {
  const pct = Math.round((present / total) * 100);
  const isUp = trend > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Building2 size={11} color={C.outerGreen} />
          <span style={{ fontSize: 12, fontWeight: 600, color: C.primaryDark }}>{name}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {trend !== 0 && (
            <span style={{
              display: "flex", alignItems: "center", gap: 3,
              fontSize: 10, fontWeight: 700,
              color: isUp ? C.primary : C.red,
            }}>
              {isUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
              {isUp ? "+" : ""}{trend}
            </span>
          )}
          <span style={{ fontSize: 11, color: C.outerGreen }}>
            {present}/{total} · <strong style={{ color: C.primaryDark }}>{pct}%</strong>
          </span>
        </div>
      </div>
      <div style={{ height: 8, borderRadius: 6, background: C.surface2, overflow: "hidden" }}>
        <div style={{
          height: "100%", borderRadius: 6, width: `${pct}%`,
          background: pct >= 90
            ? C.primary
            : pct >= 75
            ? C.golden
            : C.red,
          transition: "width 0.5s ease",
        }} />
      </div>
    </div>
  );
}

function SparkLine({ values }: { values: number[] }) {
  if (values.length === 0) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const H = 44, W = 180;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1 || 1)) * W;
    const y = H - ((v - min) / (max - min + 1)) * H;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke={C.primary} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => {
        const x = (i / (values.length - 1 || 1)) * W;
        const y = H - ((v - min) / (max - min + 1)) * H;
        return <circle key={i} cx={x} cy={y} r="3" fill={C.primary} />;
      })}
    </svg>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ReportsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<"today" | "week" | "month">("week");

  const today = new Date();
  const endDate = today.toISOString().slice(0, 10);
  const startDate = (() => {
    if (selectedPeriod === "today") return endDate;
    if (selectedPeriod === "week") {
      const d = new Date(today);
      d.setDate(d.getDate() - 6);
      return d.toISOString().slice(0, 10);
    }
    const d = new Date(today.getFullYear(), today.getMonth(), 1);
    return d.toISOString().slice(0, 10);
  })();

  const weeklyTrend = useQuery(api.attendance.getWeeklyTrend, {});
  const rangeSummary = useQuery(api.attendance.getRangeSummary, {
    startDate,
    endDate,
  });
  const lateArrivals = useQuery(api.attendance.getLateArrivalsRange, {
    startDate,
    endDate,
  });
  const absenceRows = useQuery(api.attendance.getAbsenceReportRange, {
    startDate,
    endDate,
  });

  const weeklyValues = useMemo(
    () => (weeklyTrend ?? []).map((p) => p.percentage),
    [weeklyTrend]
  );
  const dayLabels = useMemo(
    () =>
      (weeklyTrend ?? []).map((p) =>
        new Date(p.date).toLocaleDateString("en-GB", { weekday: "short" })
      ),
    [weeklyTrend]
  );
  const avgAttendance = useMemo(() => {
    if (weeklyValues.length === 0) return 0;
    return Math.round(
      weeklyValues.reduce((a, b) => a + b, 0) / weeklyValues.length
    );
  }, [weeklyValues]);

  const departmentRows = useMemo(
    () =>
      (rangeSummary?.byDepartment ?? []).map((d) => ({
        name: d.departmentName,
        present: d.present + d.late,
        total: d.total,
        trend: d.trend ?? 0,
      })),
    [rangeSummary]
  );

  const presentCount = rangeSummary?.present ?? 0;
  const lateCount = rangeSummary?.late ?? 0;
  const absentCount = absenceRows?.length ?? rangeSummary?.absent ?? 0;

  const exportData = (title: string) => {
    if (title === "Daily Summary") {
      return (rangeSummary?.daily ?? []).map((d) => ({
        Date: d.date,
        Present: d.present,
        Late: d.late,
        Absent: d.absent,
        AttendanceRate: `${d.attendanceRate}%`,
      }));
    }
    if (title === "Monthly Report") {
      return (rangeSummary?.byDepartment ?? []).map((d) => ({
        Department: d.departmentName,
        Present: d.present,
        Late: d.late,
        Absent: d.absent,
        Total: d.total,
        AttendanceRate: `${d.attendanceRate}%`,
      }));
    }
    if (title === "Late Arrivals") {
      return (lateArrivals ?? []).map((r) => ({
        Date: r.date,
        EmployeeId: r.staffId,
        Name: r.name,
        Department: r.department,
        CheckIn: r.checkIn,
      }));
    }
    return (absenceRows ?? []).map((r) => ({
      Date: r.date,
      EmployeeId: r.staffId,
      Name: r.name,
      Department: r.department,
      Status: "Absent",
    }));
  };

  const handleExport = (title: string, format: string) => {
    const rows = exportData(title);
    const safeTitle = title.toLowerCase().replace(/\s+/g, "-");
    if (format === "Excel") {
      downloadXlsx(rows, `${safeTitle}.xlsx`, title);
      return;
    }
    downloadCsv(rows, `${safeTitle}.csv`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: C.surface2, border: `1px solid ${C.border}`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <BarChart3 size={15} color={C.primary} />
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: C.primaryDark, margin: 0, letterSpacing: "-0.03em" }}>
              Reports & Analytics
            </h1>
          </div>
          <p style={{ fontSize: 13, color: C.outerGreen, margin: 0 }}>
            Generate exports and review high-level attendance summaries.
          </p>
        </div>

        <button style={{
          display: "flex", alignItems: "center", gap: 7,
          padding: "9px 14px", borderRadius: 9, cursor: "pointer",
          border: `1px solid ${C.border}`, background: "#fff",
          color: C.primaryDark, fontSize: 12, fontWeight: 600,
          boxShadow: "none",
        }}>
          <Mail size={13} /> Schedule Email Reports
        </button>
      </div>

      {/* ── Top KPI row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>

        {/* Avg Attendance sparkline card */}
        <div style={{
          gridColumn: "1 / 2",
          background: "#fff", borderRadius: 16, padding: "18px 20px",
          display: "flex", flexDirection: "column", gap: 10,
          boxShadow: "none",
          border: `1px solid ${C.border}`,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Sparkles size={13} color={C.primary} />
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.10em", textTransform: "uppercase", color: C.outerGreen }}>
              Avg Attendance Rate
            </span>
          </div>
          <div style={{ fontSize: 36, fontWeight: 800, color: C.primaryDark, letterSpacing: "-0.03em", lineHeight: 1 }}>
            {avgAttendance}<span style={{ fontSize: 20, color: C.primary }}>%</span>
          </div>
          <SparkLine values={weeklyValues} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
            {dayLabels.map((d, i) => (
              <span key={i} style={{ fontSize: 9, color: C.outerGreen, fontWeight: 600 }}>{d}</span>
            ))}
          </div>
        </div>

        {/* Period selector + quick stats */}
        <div style={{
          gridColumn: "2 / 4",
          background: "#fff", borderRadius: 16, padding: "18px 20px",
          border: `1px solid ${C.border}`, display: "flex", flexDirection: "column", gap: 16,
        }}>
          {/* Period toggle */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.primaryDark }}>Quick Metrics</span>
            <div style={{ display: "flex", gap: 4, background: C.surface2, borderRadius: 9, padding: 3, border: `1px solid ${C.border}` }}>
              {(["today", "week", "month"] as const).map(p => (
                <button key={p} onClick={() => setSelectedPeriod(p)} style={{
                  padding: "4px 12px", borderRadius: 7, border: "none", cursor: "pointer",
                  background: selectedPeriod === p ? "#fff" : "transparent",
                  color: selectedPeriod === p ? C.primaryDark : C.outerGreen,
                  fontSize: 11, fontWeight: 600, textTransform: "capitalize",
                  transition: "all 0.15s",
                }}>{p}</button>
              ))}
            </div>
          </div>

          {/* Metric pills */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
            {[
              { label: "Present",  value: String(presentCount), icon: FileText,   color: C.primary,  bg: "#E8F5E9" },
              { label: "Late",     value: String(lateCount),   icon: Clock,      color: "#7A5C00",  bg: C.cream   },
              { label: "Absent",   value: String(absentCount), icon: UserX,      color: C.red,      bg: "#FFEBEE" },
            ].map(m => {
              const Icon = m.icon;
              return (
                <div key={m.label} style={{
                  padding: "12px 14px", borderRadius: 10,
                  background: m.bg, border: `1px solid ${m.color}22`,
                  display: "flex", flexDirection: "column", gap: 6,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Icon size={12} color={m.color} />
                    <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: m.color }}>{m.label}</span>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: m.color, lineHeight: 1 }}>{m.value}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Export + Department ── */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>

        {/* Export cards */}
        <div style={{
          background: "#fff", borderRadius: 16, padding: "18px 20px",
          border: `1.5px solid ${C.border}`,
          boxShadow: "0 1px 6px rgba(27,61,27,0.05)",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 14, fontWeight: 700, color: C.primaryDark, margin: 0 }}>Export Attendance</h2>
              <p style={{ fontSize: 11, color: C.outerGreen, margin: "4px 0 0" }}>
                Triggers report generation with secure, time-limited download links.
              </p>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {exportCards.map(card => (
              <ExportCard
                key={card.title}
                {...card}
                onExport={() => handleExport(card.title, card.format)}
              />
            ))}
          </div>
        </div>

        {/* Department summary */}
        <div style={{
          background: "#fff", borderRadius: 16, padding: "18px 20px",
          border: `1px solid ${C.border}`,
          boxShadow: "none",
          display: "flex", flexDirection: "column", gap: 14,
        }}>
          <div>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: C.primaryDark, margin: 0 }}>By Department</h2>
            <p style={{ fontSize: 11, color: C.outerGreen, marginTop: 4 }}>
              Live aggregates per department. Bar color reflects rate.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {departmentRows.map(d => <DeptBar key={d.name} {...d} />)}
          </div>

          {/* Legend */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", paddingTop: 8, borderTop: `1px solid ${C.surface2}` }}>
            {[
              { label: "≥ 90%", color: C.primary },
              { label: "75–89%", color: C.golden },
              { label: "< 75%", color: C.red },
            ].map(l => (
              <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 10, height: 10, borderRadius: 3, background: l.color }} />
                <span style={{ fontSize: 10, color: C.outerGreen, fontWeight: 500 }}>{l.label}</span>
              </div>
            ))}
          </div>

          <button style={{
            display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
            padding: "9px", borderRadius: 9, cursor: "pointer",
            border: `1px solid ${C.border}`, background: C.surface,
            color: C.primaryDark, fontSize: 11, fontWeight: 600,
            marginTop: "auto",
          }}>
            Full Department Report <ChevronRight size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
