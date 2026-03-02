"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Search,
  Building2,
  Download,
  SlidersHorizontal,
  Clock,
  Trash2,
  Monitor,
  Smartphone,
  Wifi,
  ChevronDown,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileEdit,
  Tablet,
} from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { downloadCsv } from "../../utils/export";

// ─── Brand tokens ─────────────────────────────────────────────────────────────
const C = {
  primaryDark: "#0f172a",
  primary: "#16a34a",
  primaryLight: "#86efac",
  outerGreen: "#475569",
  yellow: "#eab308",
  golden: "#facc15",
  cream: "#f8fafc",
  orange: "#f97316",
  red: "#dc2626",
  surface: "#f8fafc",
  surface2: "#f1f5f9",
  border: "#e2e8f0",
};

// ─── Types ────────────────────────────────────────────────────────────────────
type AttendanceStatus = "Present" | "Late" | "Absent";

type AttendanceRow = {
  employeeId: string;
  staffId: string;
  name: string;
  department: string;
  date: string;
  checkIn: string;
  status: AttendanceStatus;
  ipAddress: string;
  device: string;
  avatar: string;
  _id?: string; // log ID for stable key
};

// ─── Device parser ────────────────────────────────────────────────────────────

type DeviceInfo = {
  browser: string;
  os: string;
  isMobile: boolean;
  isTablet: boolean;
};

function parseDevice(ua: string): DeviceInfo {
  if (!ua || ua === "unknown") return { browser: "Unknown", os: "Unknown", isMobile: false, isTablet: false };

  // OS detection
  let os = "Unknown";
  if (/windows nt 10/i.test(ua))       os = "Windows 10";
  else if (/windows nt 11/i.test(ua))  os = "Windows 11";
  else if (/windows/i.test(ua))        os = "Windows";
  else if (/ipad/i.test(ua))           os = "iPadOS";
  else if (/iphone/i.test(ua))         os = "iOS";
  else if (/mac os x/i.test(ua))       os = "macOS";
  else if (/android/i.test(ua))        os = "Android";
  else if (/linux/i.test(ua))          os = "Linux";
  else if (/cros/i.test(ua))           os = "ChromeOS";

  // Browser detection (order matters — Edge and OPR must come before Chrome)
  let browser = "Unknown";
  if (/edg\//i.test(ua))               browser = "Edge";
  else if (/opr\//i.test(ua) || /opera/i.test(ua)) browser = "Opera";
  else if (/samsungbrowser/i.test(ua)) browser = "Samsung";
  else if (/firefox\//i.test(ua))      browser = "Firefox";
  else if (/chrome\//i.test(ua))       browser = "Chrome";
  else if (/safari\//i.test(ua))       browser = "Safari";
  else if (/msie|trident/i.test(ua))   browser = "IE";

  const isMobile = /iphone|android(?!.*tablet)|mobile/i.test(ua);
  const isTablet = /ipad|tablet|playbook|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua));

  return { browser, os, isMobile, isTablet };
}

function DeviceCell({ ua }: { ua: string }) {
  const { browser, os, isMobile, isTablet } = parseDevice(ua);
  const Icon = isTablet ? Tablet : isMobile ? Smartphone : Monitor;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <Icon size={12} color={C.outerGreen} />
      <span style={{ fontSize: 11, color: C.primaryDark, fontWeight: 500 }}>{browser}</span>
      <span style={{ fontSize: 10, color: C.outerGreen }}>· {os}</span>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const avatarBg = (index: number) =>
  [C.primary, C.outerGreen, C.primaryDark, "#145B2A", "#2A5C2A", C.outerGreen][index % 6];

// Status pill styling (matches dashboard semantics: Late = yellow, Absent = red)
const statusConfig = (s: AttendanceStatus) => ({
  Present: {
    bg: "#E8F5E9",
    color: C.primary,
    border: "#A5D6A7",
    icon: CheckCircle2,
    label: "Present",
  },
  Late: {
    bg: "#FFFDE7",
    color: "#7A5C00",
    border: C.golden,
    icon: AlertCircle,
    label: "Late",
  },
  Absent: {
    bg: "#FFEBEE",
    color: C.red,
    border: "#EF9A9A",
    icon: XCircle,
    label: "Absent",
  },
}[s]);

const cleanIp = (value: string | undefined) => {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return "—";
  const normalized = trimmed.replace(/^::ffff:/i, "");
  if (normalized.toLowerCase() === "unknown") return "—";
  return normalized;
};

function formatDate(raw: string) {
  const d = new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: C.outerGreen }}>
        {label}
      </span>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "8px 12px", borderRadius: 9, border: `1px solid ${C.border}`,
  background: "#fff", fontSize: 12, color: C.primaryDark,
  fontFamily: "inherit", outline: "none", transition: "border 0.15s",
};

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AttendancePage() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [department, setDepartment] = useState("all");
  const [employeeQuery, setQuery] = useState("");
  const [statusFilter, setStatus] = useState<AttendanceStatus | "all">("all");

  const rows = useQuery(api.attendance.getDailyRows, { date }) as AttendanceRow[] | undefined;
  const safeRows = useMemo(() => rows ?? [], [rows]);

  const departments = useMemo(
    () => Array.from(new Set(safeRows.map((r) => r.department))).sort(),
    [safeRows]
  );

  const filtered = useMemo(
    () =>
      safeRows.filter((row) => {
        const matchDept   = department === "all" || row.department === department;
        const matchQuery  = !employeeQuery.trim() ||
          row.name.toLowerCase().includes(employeeQuery.toLowerCase()) ||
          row.staffId.toLowerCase().includes(employeeQuery.toLowerCase());
        const matchStatus = statusFilter === "all" || row.status === statusFilter;
        return matchDept && matchQuery && matchStatus;
      }),
    [safeRows, department, employeeQuery, statusFilter]
  );

  const exportRows = filtered.map((row) => ({
    Date:       row.date,
    EmployeeId: row.staffId,
    Name:       row.name,
    Department: row.department,
    Status:     row.status,
    CheckIn:    row.checkIn,
    IP:         cleanIp(row.ipAddress),
    Device:     row.device,
  }));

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
              <CalendarDays size={15} color={C.primary} />
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: C.primaryDark, margin: 0, letterSpacing: "-0.02em" }}>
              Attendance Logs
            </h1>
          </div>
          <p style={{ fontSize: 13, color: C.outerGreen, margin: 0 }}>
            Review, filter, and manage attendance records captured via QR scans.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => downloadCsv(exportRows, `attendance-${date}.csv`)}
            style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "9px 14px", borderRadius: 9, cursor: "pointer",
              border: `1px solid ${C.border}`, background: "#fff",
              color: C.primaryDark, fontSize: 12, fontWeight: 600,
            }}
          >
            <Download size={13} /> Export CSV
          </button>
          <button
            type="button"
            style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "9px 14px", borderRadius: 9, cursor: "pointer",
              border: "none", background: C.primary,
              color: "#fff", fontSize: 12, fontWeight: 600,
            }}
          >
            <FileEdit size={13} /> Manual Override
          </button>
        </div>
      </div>

      {/* ── Filters + Table ── */}
      <div style={{
        background: "#fff", borderRadius: 16,
        border: `1px solid ${C.border}`, overflow: "hidden",
      }}>

        {/* Filter bar */}
        <div style={{
          padding: "16px 20px", borderBottom: `1px solid ${C.surface2}`,
          display: "flex", alignItems: "flex-end", flexWrap: "wrap", gap: 14,
        }}>
          {/* Date */}
          <FilterField label="Date">
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <CalendarDays size={13} color={C.outerGreen} style={{ position: "absolute", left: 10, pointerEvents: "none" }} />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{ ...inputStyle, paddingLeft: 30, width: 148 }}
              />
            </div>
          </FilterField>

          {/* Department */}
          <FilterField label="Department">
            <div style={{ position: "relative" }}>
              <Building2 size={13} color={C.outerGreen} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
              <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                style={{ ...inputStyle, paddingLeft: 30, paddingRight: 30, appearance: "none", width: 148, cursor: "pointer" }}
              >
                <option value="all">All Departments</option>
                {departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </FilterField>

          {/* Status */}
          <FilterField label="Status">
            <div style={{ position: "relative" }}>
              <SlidersHorizontal size={13} color={C.outerGreen} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
              <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
              <select
                value={statusFilter}
                onChange={(e) => setStatus(e.target.value as AttendanceStatus | "all")}
                style={{ ...inputStyle, paddingLeft: 30, paddingRight: 30, appearance: "none", width: 130, cursor: "pointer" }}
              >
                <option value="all">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Absent">Absent</option>
              </select>
            </div>
          </FilterField>

          {/* Search */}
          <FilterField label="Employee">
            <div style={{ position: "relative" }}>
              <Search size={13} color={C.outerGreen} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
              <input
                type="text"
                value={employeeQuery}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Name or ID…"
                style={{ ...inputStyle, paddingLeft: 30, width: 200 }}
              />
            </div>
          </FilterField>

          <span style={{ marginLeft: "auto", fontSize: 11, color: C.outerGreen, alignSelf: "flex-end", paddingBottom: 2 }}>
            {filtered.length} record{filtered.length !== 1 ? "s" : ""} found
          </span>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ background: C.surface, borderBottom: `1px solid ${C.border}` }}>
                {["Employee", "Department", "Date", "Check-In", "Status", "IP Address", "Device", "Actions"].map((h) => (
                  <th key={h} style={{
                    padding: "10px 14px", textAlign: "left",
                    fontSize: 10, fontWeight: 700, letterSpacing: "0.10em",
                    textTransform: "uppercase", color: C.outerGreen, whiteSpace: "nowrap",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows === undefined ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: "40px 20px", color: C.outerGreen, fontSize: 13 }}>
                    Loading attendance records…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: "40px 20px", color: C.outerGreen, fontSize: 13 }}>
                    No records match the current filters.
                  </td>
                </tr>
              ) : filtered.map((row, i) => {
                const s          = statusConfig(row.status);
                const StatusIcon = s.icon;
                // Prefer log _id for key; fall back to staffId+date to avoid collisions
                const rowKey = row._id ?? `${row.staffId}-${row.date}`;

                return (
                  <tr
                    key={rowKey}
                    style={{ borderBottom: i < filtered.length - 1 ? `1px solid ${C.surface2}` : "none", transition: "background 0.12s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = C.surface)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    {/* Employee */}
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                          background: avatarBg(i), color: "#fff",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 10, fontWeight: 700,
                        }}>
                          {row.avatar}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: C.primaryDark }}>{row.name}</div>
                          <div style={{ fontSize: 10, color: C.outerGreen }}>{row.staffId}</div>
                        </div>
                      </div>
                    </td>

                    {/* Department */}
                    <td style={{ padding: "12px 14px" }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        padding: "3px 9px", borderRadius: 6,
                        background: C.surface2, color: C.primaryDark, fontSize: 11, fontWeight: 500,
                      }}>
                        <Building2 size={10} color={C.outerGreen} />
                        {row.department}
                      </span>
                    </td>

                    {/* Date */}
                    <td style={{ padding: "12px 14px", color: C.primaryDark, fontWeight: 500 }}>
                      {formatDate(row.date)}
                    </td>

                    {/* Check-in */}
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <Clock size={12} color={C.outerGreen} />
                        <span style={{ color: C.primaryDark, fontWeight: 500 }}>
                          {row.checkIn || "—"}
                        </span>
                      </div>
                    </td>

                    {/* Status */}
                    <td style={{ padding: "12px 14px" }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        padding: "4px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600,
                        background: s.bg, color: s.color, border: `1px solid ${s.border}`,
                      }}>
                        <StatusIcon size={11} strokeWidth={2.5} />
                        {s.label}
                      </span>
                    </td>

                    {/* IP */}
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <Wifi size={11} color={C.outerGreen} />
                        <span style={{ fontFamily: "monospace", fontSize: 11, color: C.outerGreen }}>
                          {cleanIp(row.ipAddress)}
                        </span>
                      </div>
                    </td>

                    {/* Device — parsed from user agent */}
                    <td style={{ padding: "12px 14px" }}>
                      <DeviceCell ua={row.device} />
                    </td>

                    {/* Actions — edit removed */}
                    <td style={{ padding: "12px 14px" }}>
                      <button
                        type="button"
                        style={{
                          display: "flex", alignItems: "center", gap: 4,
                          padding: "5px 10px", borderRadius: 7, cursor: "pointer",
                          border: `1px solid rgba(220,38,38,0.2)`, background: "#fef2f2",
                          color: C.red, fontSize: 11, fontWeight: 600,
                          transition: "all 0.12s",
                        }}
                      >
                        <Trash2 size={11} /> Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div style={{
          padding: "12px 20px", borderTop: `1px solid ${C.surface2}`,
          display: "flex", alignItems: "center", gap: 8,
        }}>
          <Clock size={12} color={C.outerGreen} />
          <span style={{ fontSize: 11, color: C.outerGreen }}>
            Future: add <strong>check-out</strong> column to compute total hours per employee with minimum on-site rules.
          </span>
        </div>
      </div>
    </div>
  );
}
