"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Settings, Clock, Building2, Shield, Save, CheckCircle2,
  Globe, KeyRound, ChevronDown, Eye, EyeOff,
  AlertTriangle, Trash2, Bell, Database,
  Mail, Smartphone, Download, RefreshCw,
  ShieldCheck, Info, X,
} from "lucide-react";
import { downloadCsv, downloadXlsx } from "../../utils/export";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";

// ─── Tokens ───────────────────────────────────────────────────────────────────
const C = {
  primaryDark: "#0f172a",
  primary: "#16a34a",
  outerGreen: "#475569",
  surface: "#f8fafc",
  surface2: "#f1f5f9",
  border: "#e2e8f0",
  red: "#dc2626",
  amber: "#d97706",
  amberBg: "#fffbeb",
  amberBorder: "#fde68a",
};

// ─── Shared ───────────────────────────────────────────────────────────────────
const inp: React.CSSProperties = {
  width: "100%", padding: "9px 12px", borderRadius: 9,
  border: `1.5px solid ${C.border}`, fontSize: 12,
  color: C.primaryDark, fontFamily: "inherit", outline: "none",
  boxSizing: "border-box", background: "#fff",
};
const lbl: React.CSSProperties = {
  fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
  textTransform: "uppercase", color: C.outerGreen, display: "block", marginBottom: 5,
};

// ─── Toggle ───────────────────────────────────────────────────────────────────
function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} style={{ width: 40, height: 22, borderRadius: 11, border: "none", cursor: "pointer", background: on ? C.primary : C.border, position: "relative", flexShrink: 0, transition: "background 0.2s" }}>
      <span style={{ position: "absolute", top: 3, left: on ? 21 : 3, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }} />
    </button>
  );
}

// ─── Section Card ─────────────────────────────────────────────────────────────
function SectionCard({ icon: Icon, iconColor = C.primary, title, desc, children }: { icon: React.ElementType; iconColor?: string; title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${C.border}`, overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.surface2}`, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: C.surface2, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={14} color={iconColor} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: C.primaryDark }}>{title}</div>
          {desc && <div style={{ fontSize: 11, color: C.outerGreen, marginTop: 1 }}>{desc}</div>}
        </div>
      </div>
      <div style={{ padding: "20px" }}>{children}</div>
    </div>
  );
}

// ─── Toggle Row ───────────────────────────────────────────────────────────────
function ToggleRow({ label, sublabel, on, onChange }: { label: string; sublabel?: string; on: boolean; onChange: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "12px 0", borderBottom: `1px solid ${C.surface2}` }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: C.primaryDark }}>{label}</div>
        {sublabel && <div style={{ fontSize: 11, color: C.outerGreen, marginTop: 2 }}>{sublabel}</div>}
      </div>
      <Toggle on={on} onChange={onChange} />
    </div>
  );
}

// ─── Ghost button ─────────────────────────────────────────────────────────────
function GhostBtn({ icon: Icon, children, onClick }: { icon: React.ElementType; children: React.ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 9, border: `1px solid ${C.border}`, background: C.surface2, fontSize: 12, fontWeight: 600, cursor: "pointer", color: C.outerGreen }}>
      <Icon size={12} /> {children}
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const settings = useQuery(api.settings.getAll, {});
  const updateSettings = useMutation(api.settings.bulkUpdate);
  const seedSettings = useMutation(api.settings.seed);

  const settingsMap = useMemo(
    () => new Map((settings ?? []).map((s) => [s.key, s.value])),
    [settings]
  );

  // Org
  const [orgName, setOrgName] = useState<string | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
  const [dateFormat, setDateFormat] = useState<string | null>(null);

  // Attendance
  const [workStart, setWorkStart] = useState<string | null>(null);
  const [workEnd, setWorkEnd] = useState<string | null>(null);
  const [cutoff, setCutoff] = useState<string | null>(null);
  const [lateWindow, setLateWindow] = useState<string | null>(null);
  const [weekends, setWeekends] = useState<boolean | null>(null);

  // Security
  const [twoFactor, setTwoFactor] = useState<boolean | null>(null);
  const [ipLock, setIpLock] = useState<boolean | null>(null);
  const [sessionExp, setSessionExp] = useState<string | null>(null);
  const [showPwd, setShowPwd] = useState(false);
  const [pwdVal, setPwdVal] = useState("");

  // QR
  const [tokenExpiry, setTokenExpiry] = useState<string | null>(null);
  const [autoRegen, setAutoRegen] = useState<boolean | null>(null);
  const [qrStrategy, setQrStrategy] = useState<string | null>(null);
  const [networkBaseUrl, setNetworkBaseUrl] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem("network_base_url") ?? "";
    } catch {
      return "";
    }
  });

  // Notifications
  const [emailOn, setEmailOn] = useState<boolean | null>(null);
  const [smsOn, setSmsOn] = useState<boolean | null>(null);
  const [pushOn, setPushOn] = useState<boolean | null>(null);
  const [alertEmail, setAlertEmail] = useState<string | null>(null);
  const [digest, setDigest] = useState<string | null>(null);

  // Data
  const [retention, setRetention] = useState<string | null>(null);
  const [backupFreq, setBackupFreq] = useState<string | null>(null);
  const [backupTime, setBackupTime] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<string | null>(null);

  // UI state
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "info"; text: string } | null>(null);

  useEffect(() => {
    if (settings && settings.length === 0) {
      seedSettings({});
    }
  }, [settings, seedSettings]);

  const getSetting = <T,>(key: string, fallback: T) =>
    (settingsMap.has(key) ? (settingsMap.get(key) as T) : fallback);

  const orgNameValue = orgName ?? getSetting("org_name", "DVLA Ghana");
  const timezoneValue = timezone ?? getSetting("org_timezone", "Africa/Accra");
  const dateFormatValue = dateFormat ?? getSetting("org_date_format", "DD/MM/YYYY");
  const workStartValue = workStart ?? getSetting("attendance_work_start", "08:00");
  const workEndValue = workEnd ?? getSetting("attendance_work_end", "17:00");
  const cutoffValue = cutoff ?? getSetting("attendance_cutoff", "08:30");
  const lateWindowValue = lateWindow ?? getSetting("attendance_late_window", "15");
  const weekendsValue = weekends ?? getSetting("attendance_weekends", false);
  const twoFactorValue = twoFactor ?? getSetting("security_two_factor", true);
  const ipLockValue = ipLock ?? getSetting("security_ip_lock", false);
  const sessionExpValue = sessionExp ?? getSetting("security_session_hours", "8");
  const tokenExpiryValue = tokenExpiry ?? getSetting("qr_token_expiry_days", "90");
  const autoRegenValue = autoRegen ?? getSetting("qr_auto_regenerate", false);
  const qrStrategyValue = qrStrategy ?? getSetting("qr_strategy", "encrypted");
  const networkBaseUrlValue = networkBaseUrl ?? "";

  const emailOnValue = emailOn ?? getSetting("notifications_email_enabled", true);
  const smsOnValue = smsOn ?? getSetting("notifications_sms_enabled", false);
  const pushOnValue = pushOn ?? getSetting("notifications_push_enabled", true);
  const alertEmailValue = alertEmail ?? getSetting("notifications_alert_email", "alerts@dvla.gov.gh");
  const digestValue = digest ?? getSetting("notifications_digest", "daily");
  const retentionValue = retention ?? getSetting("data_retention_days", "365");
  const backupFreqValue = backupFreq ?? getSetting("data_backup_frequency", "daily");
  const backupTimeValue = backupTime ?? getSetting("data_backup_time", "02:00");
  const exportFormatValue = exportFormat ?? getSetting("data_export_format", "csv");

  const mark = () => setDirty(true);
  const notify = (text: string, type: "success" | "info" = "info") => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 2500);
  };
  const handleSave = async () => {
    if (!dirty) return;

    // Basic validation for optional dev network base URL
    const trimmedNetworkBaseUrl = networkBaseUrlValue.trim();
    if (
      trimmedNetworkBaseUrl &&
      !/^https?:\/\//i.test(trimmedNetworkBaseUrl)
    ) {
      notify(
        "Scanner base URL must start with http:// or https://",
        "info"
      );
      return;
    }
    await updateSettings({
      updates: [
        { key: "org_name", value: orgNameValue },
        { key: "org_timezone", value: timezoneValue },
        { key: "org_date_format", value: dateFormatValue },
        { key: "attendance_work_start", value: workStartValue },
        { key: "attendance_work_end", value: workEndValue },
        { key: "attendance_cutoff", value: cutoffValue },
        { key: "attendance_late_window", value: lateWindowValue },
        { key: "attendance_weekends", value: weekendsValue },
        { key: "security_two_factor", value: twoFactorValue },
        { key: "security_ip_lock", value: ipLockValue },
        { key: "security_session_hours", value: sessionExpValue },
        { key: "qr_token_expiry_days", value: tokenExpiryValue },
        { key: "qr_auto_regenerate", value: autoRegenValue },
        { key: "qr_strategy", value: qrStrategyValue },
        { key: "notifications_email_enabled", value: emailOnValue },
        { key: "notifications_sms_enabled", value: smsOnValue },
        { key: "notifications_push_enabled", value: pushOnValue },
        { key: "notifications_alert_email", value: alertEmailValue },
        { key: "notifications_digest", value: digestValue },
        { key: "data_retention_days", value: retentionValue },
        { key: "data_backup_frequency", value: backupFreqValue },
        { key: "data_backup_time", value: backupTimeValue },
        { key: "data_export_format", value: exportFormatValue },
      ],
    });

    // Persist optional dev network base URL for QR codes (used by getBaseUrl)
    if (typeof window !== "undefined") {
      try {
        if (trimmedNetworkBaseUrl) {
          window.localStorage.setItem(
            "network_base_url",
            trimmedNetworkBaseUrl.replace(/\/+$/, "")
          );
        } else {
          window.localStorage.removeItem("network_base_url");
        }
      } catch {
        // ignore storage failures
      }
    }
    setSaved(true); setDirty(false);
    notify("Settings saved successfully.", "success");
    setTimeout(() => setSaved(false), 2500);
  };

  const TIMEZONES = ["Africa/Accra", "Europe/London", "America/New_York", "Europe/Paris", "Asia/Dubai", "Asia/Singapore"];

  const exportRows = [
    { Section: "Organisation", Key: "Name", Value: orgNameValue },
    { Section: "Organisation", Key: "Timezone", Value: timezoneValue },
    { Section: "Organisation", Key: "DateFormat", Value: dateFormatValue },
    { Section: "Attendance", Key: "WorkStart", Value: workStartValue },
    { Section: "Attendance", Key: "WorkEnd", Value: workEndValue },
    { Section: "Attendance", Key: "LateCutoff", Value: cutoffValue },
    { Section: "Attendance", Key: "GracePeriodMinutes", Value: lateWindowValue },
    { Section: "Attendance", Key: "CountWeekends", Value: weekendsValue ? "Yes" : "No" },
    { Section: "Security", Key: "TwoFactor", Value: twoFactorValue ? "Enabled" : "Disabled" },
    { Section: "Security", Key: "IPAllowlist", Value: ipLockValue ? "Enabled" : "Disabled" },
    { Section: "Security", Key: "SessionExpiryHours", Value: sessionExpValue },
    { Section: "QR", Key: "TokenExpiryDays", Value: tokenExpiryValue },
    { Section: "QR", Key: "AutoRegenerate", Value: autoRegenValue ? "Enabled" : "Disabled" },
    { Section: "QR", Key: "DefaultStrategy", Value: qrStrategyValue },
    { Section: "Notifications", Key: "EmailAlerts", Value: emailOnValue ? "On" : "Off" },
    { Section: "Notifications", Key: "SmsAlerts", Value: smsOnValue ? "On" : "Off" },
    { Section: "Notifications", Key: "PushAlerts", Value: pushOnValue ? "On" : "Off" },
    { Section: "Notifications", Key: "Digest", Value: digestValue },
    { Section: "Notifications", Key: "AlertEmail", Value: alertEmailValue },
    { Section: "Data", Key: "RetentionDays", Value: retentionValue },
    { Section: "Data", Key: "BackupFrequency", Value: backupFreqValue },
    { Section: "Data", Key: "BackupTime", Value: backupTimeValue },
    { Section: "Data", Key: "ExportFormat", Value: exportFormatValue },
  ];

  const handleBackupExport = () => {
    const base = `settings-backup-${new Date().toISOString().slice(0, 10)}`;
    if (exportFormatValue === "xlsx") {
      downloadXlsx(exportRows, `${base}.xlsx`, "Settings");
      notify("Backup exported.");
      return;
    }
    downloadCsv(exportRows, `${base}.csv`);
    notify("Backup exported.");
  };

  return (
    <>
      <Authenticated>
        <>
          <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}`}</style>

          {/* ── Reset Modal ── */}
          {showReset && (
            <div onClick={() => setShowReset(false)} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,23,42,0.5)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 18, padding: 28, width: 360, boxShadow: "0 20px 60px rgba(0,0,0,0.15)", textAlign: "center" }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: "#fef2f2", border: "1px solid rgba(220,38,38,0.2)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                  <AlertTriangle size={22} color={C.red} />
                </div>
                <div style={{ fontWeight: 800, fontSize: 15, color: C.primaryDark, marginBottom: 8 }}>Reset All Data?</div>
                <div style={{ fontSize: 12, color: C.outerGreen, marginBottom: 24, lineHeight: 1.7 }}>
                  This will <strong style={{ color: C.red }}>permanently delete</strong> all employees, attendance records, QR tokens, and audit logs. This cannot be undone.
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => setShowReset(false)} style={{ flex: 1, padding: "10px", borderRadius: 10, border: `1px solid ${C.border}`, background: "#fff", color: C.primaryDark, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                  <button onClick={() => { setShowReset(false); notify("All data reset.", "info"); }} style={{ flex: 1, padding: "10px", borderRadius: 10, border: "none", background: C.red, color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Yes, Reset</button>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>

            {/* ── Header ── */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 9, background: C.surface2, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Settings size={16} color={C.primary} />
                  </div>
                  <h1 style={{ fontSize: 22, fontWeight: 800, color: C.primaryDark, margin: 0, letterSpacing: "-0.03em" }}>Settings</h1>
                </div>
                <p style={{ fontSize: 12, color: C.outerGreen, margin: 0 }}>Configure your organisation, attendance rules, security, QR, notifications, and data preferences.</p>
              </div>
              <div style={{ display: "flex", gap: 9 }}>
                <button onClick={handleBackupExport} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 15px", borderRadius: 9, cursor: "pointer", border: `1px solid ${C.border}`, background: "#fff", color: C.primaryDark, fontSize: 12, fontWeight: 600 }}>
                  <Download size={13} /> Export Backup
                </button>
                <button
                  onClick={handleSave}
                  disabled={!dirty}
                  style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 18px", borderRadius: 9, cursor: dirty ? "pointer" : "not-allowed", border: "none", background: saved ? "#15803d" : dirty ? C.primary : C.border, color: "#fff", fontSize: 12, fontWeight: 700, transition: "background 0.2s", opacity: dirty ? 1 : 0.65 }}
                >
                  {saved ? <><CheckCircle2 size={13} /> Saved!</> : <><Save size={13} /> Save Changes</>}
                </button>
              </div>
            </div>

            {/* ── Toast ── */}
            {toast && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 10, background: toast.type === "success" ? "#ecfdf5" : C.surface2, border: `1px solid ${toast.type === "success" ? "rgba(22,163,74,0.2)" : C.border}`, animation: "fadeUp 0.2s ease" }}>
                {toast.type === "success" ? <CheckCircle2 size={14} color={C.primary} /> : <Info size={14} color={C.outerGreen} />}
                <span style={{ fontSize: 12, fontWeight: 600, color: toast.type === "success" ? C.primary : C.outerGreen }}>{toast.text}</span>
                <button onClick={() => setToast(null)} style={{ marginLeft: "auto", border: "none", background: "none", cursor: "pointer", padding: 2 }}><X size={12} color={C.outerGreen} /></button>
              </div>
            )}

            {/* ── Quick status row ── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
              {[
                { icon: ShieldCheck, label: "2FA", value: twoFactorValue ? "Enabled" : "Disabled", active: twoFactorValue },
                { icon: Bell, label: "Notifications", value: [emailOnValue && "Email", smsOnValue && "SMS", pushOnValue && "Push"].filter(Boolean).join(", ") || "Off", active: emailOnValue || smsOnValue || pushOnValue },
                { icon: Database, label: "Backup", value: `${backupFreqValue} · ${backupTimeValue}`, active: true },
                { icon: KeyRound, label: "Token expiry", value: `${tokenExpiryValue} days`, active: true },
              ].map(s => {
                const Icon = s.icon;
                return (
                  <div key={s.label} style={{ background: "#fff", borderRadius: 12, border: `1px solid ${C.border}`, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: s.active ? "#ecfdf5" : C.surface2, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Icon size={15} color={s.active ? C.primary : C.outerGreen} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: C.outerGreen }}>{s.label}</div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: C.primaryDark, marginTop: 2 }}>{s.value}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ── 2-column grid ── */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

              {/* Organisation */}
              <SectionCard icon={Building2} title="Organisation" desc="Basic profile and regional settings">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div>
                    <label style={lbl}>Organisation Name</label>
                    <input style={inp} value={orgNameValue} onChange={e => { setOrgName(e.target.value); mark(); }} />
                  </div>
                  <div>
                    <label style={lbl}>Timezone</label>
                    <div style={{ position: "relative" }}>
                      <Globe size={13} color={C.outerGreen} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                      <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                      <select value={timezoneValue} onChange={e => { setTimezone(e.target.value); mark(); }} style={{ ...inp, paddingLeft: 30, paddingRight: 28, appearance: "none", cursor: "pointer" }}>
                        {TIMEZONES.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style={lbl}>Date Format</label>
                    <div style={{ position: "relative" }}>
                      <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                      <select value={dateFormatValue} onChange={e => { setDateFormat(e.target.value); mark(); }} style={{ ...inp, paddingRight: 28, appearance: "none", cursor: "pointer" }}>
                        {["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].map(f => <option key={f}>{f}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* Attendance */}
              <SectionCard icon={Clock} title="Attendance Rules" desc="Working hours and late thresholds">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={lbl}>Work Start</label>
                      <input type="time" value={workStartValue} onChange={e => { setWorkStart(e.target.value); mark(); }} style={inp} />
                    </div>
                    <div>
                      <label style={lbl}>Work End</label>
                      <input type="time" value={workEndValue} onChange={e => { setWorkEnd(e.target.value); mark(); }} style={inp} />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={lbl}>Late Cut-Off</label>
                      <input type="time" value={cutoffValue} onChange={e => { setCutoff(e.target.value); mark(); }} style={inp} />
                    </div>
                    <div>
                      <label style={lbl}>Grace Period (min)</label>
                      <input type="number" min={0} max={60} value={lateWindowValue} onChange={e => { setLateWindow(e.target.value); mark(); }} style={inp} />
                    </div>
                  </div>
                  <ToggleRow label="Count weekends" sublabel="Include Sat & Sun in attendance" on={weekendsValue} onChange={() => { setWeekends(v => !(v ?? weekendsValue)); mark(); }} />
                </div>
              </SectionCard>

              {/* Security */}
              <SectionCard icon={Shield} title="Security" desc="Authentication and session controls">
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <ToggleRow label="Two-factor authentication" sublabel="Require 2FA for all admin logins" on={twoFactorValue} onChange={() => { setTwoFactor(v => !(v ?? twoFactorValue)); mark(); }} />
                  <ToggleRow label="IP allowlist enforcement" sublabel="Restrict admin access to known IPs" on={ipLockValue} onChange={() => { setIpLock(v => !(v ?? ipLockValue)); mark(); }} />
                  <div style={{ paddingTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
                    <div>
                      <label style={lbl}>Session expiry (hours)</label>
                      <input type="number" min={1} max={72} value={sessionExpValue} onChange={e => { setSessionExp(e.target.value); mark(); }} style={inp} />
                    </div>
                    <div>
                      <label style={lbl}>Change Admin Password</label>
                      <div style={{ position: "relative" }}>
                        <input type={showPwd ? "text" : "password"} placeholder="New password…" value={pwdVal} onChange={e => { setPwdVal(e.target.value); mark(); }} style={{ ...inp, paddingRight: 36 }} />
                        <button onClick={() => setShowPwd(v => !v)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", border: "none", background: "none", cursor: "pointer", padding: 0 }}>
                          {showPwd ? <EyeOff size={14} color={C.outerGreen} /> : <Eye size={14} color={C.outerGreen} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* QR Tokens */}
              <SectionCard icon={KeyRound} title="QR Token Settings" desc="Token lifetime and rotation policy">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <ToggleRow label="Auto-regenerate on expiry" sublabel="Automatically issue new tokens when they expire" on={autoRegenValue} onChange={() => { setAutoRegen(v => !(v ?? autoRegenValue)); mark(); }} />
                  <div>
                    <label style={lbl}>Token expiry (days)</label>
                    <input type="number" min={1} max={365} value={tokenExpiryValue} onChange={e => { setTokenExpiry(e.target.value); mark(); }} style={inp} />
                  </div>
                  <div>
                    <label style={lbl}>Default QR Strategy</label>
                    <div style={{ position: "relative" }}>
                      <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                      <select value={qrStrategyValue} onChange={e => { setQrStrategy(e.target.value); mark(); }} style={{ ...inp, paddingRight: 28, appearance: "none", cursor: "pointer" }}>
                        <option value="uuid">Secure UUID</option>
                        <option value="encrypted">Encrypted Token</option>
                        <option value="signed">Signed JWT</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style={lbl}>Scanner base URL (dev / Wi‑Fi)</label>
                    <input
                      type="text"
                      placeholder="http://10.5.0.2:3000"
                      value={networkBaseUrlValue}
                      onChange={e => { setNetworkBaseUrl(e.target.value); mark(); }}
                      style={inp}
                    />
                    <div style={{ fontSize: 11, color: C.outerGreen, marginTop: 4 }}>
                      Used when generating QR links. For testing on the same Wi‑Fi, set this to your machine&apos;s network address
                      (e.g. <code>http://10.5.0.2:3000</code>) so phones can open the URL.
                    </div>
                  </div>
                  <div style={{ padding: "11px 14px", borderRadius: 10, background: C.amberBg, border: `1px solid ${C.amberBorder}`, display: "flex", gap: 8 }}>
                    <AlertTriangle size={13} color={C.amber} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span style={{ fontSize: 11, color: C.amber, lineHeight: 1.6 }}>Expiry changes apply to <strong>new tokens only</strong>. Existing tokens keep their original expiry.</span>
                  </div>
                </div>
              </SectionCard>

              {/* Notifications */}
              <SectionCard icon={Bell} title="Notifications" desc="Alert channels and digest preferences">
                <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                  <ToggleRow label="Email alerts" sublabel="Send critical alerts to admins via email" on={emailOnValue} onChange={() => { setEmailOn(v => !(v ?? emailOnValue)); mark(); }} />
                  <ToggleRow label="SMS alerts" sublabel="Send urgent alerts to verified phone numbers" on={smsOnValue} onChange={() => { setSmsOn(v => !(v ?? smsOnValue)); mark(); }} />
                  <ToggleRow label="Push (in-app) alerts" sublabel="Browser and mobile app notifications" on={pushOnValue} onChange={() => { setPushOn(v => !(v ?? pushOnValue)); mark(); }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
                  <div>
                    <label style={lbl}>Alert Digest</label>
                    <div style={{ position: "relative" }}>
                      <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                      <select value={digestValue} onChange={e => { setDigest(e.target.value); mark(); }} style={{ ...inp, paddingRight: 28, appearance: "none", cursor: "pointer" }}>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style={lbl}>Alert Email</label>
                    <input value={alertEmailValue} onChange={e => { setAlertEmail(e.target.value); mark(); }} style={inp} />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 9, marginTop: 14 }}>
                  <GhostBtn icon={Mail} onClick={() => notify("Test email sent")}>Test Email</GhostBtn>
                  <GhostBtn icon={Smartphone} onClick={() => notify("Test SMS sent")}>Test SMS</GhostBtn>
                </div>
              </SectionCard>

              {/* Data & Storage */}
              <SectionCard icon={Database} title="Data & Storage" desc="Backups, retention, and export settings">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={lbl}>Retention Period</label>
                      <div style={{ position: "relative" }}>
                        <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                        <select value={retentionValue} onChange={e => { setRetention(e.target.value); mark(); }} style={{ ...inp, paddingRight: 28, appearance: "none", cursor: "pointer" }}>
                          <option value="90">90 days</option>
                          <option value="180">6 months</option>
                          <option value="365">1 year</option>
                          <option value="730">2 years</option>
                          <option value="0">Indefinite</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label style={lbl}>Backup Frequency</label>
                      <div style={{ position: "relative" }}>
                        <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                        <select value={backupFreqValue} onChange={e => { setBackupFreq(e.target.value); mark(); }} style={{ ...inp, paddingRight: 28, appearance: "none", cursor: "pointer" }}>
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label style={lbl}>Backup Time</label>
                      <input type="time" value={backupTimeValue} onChange={e => { setBackupTime(e.target.value); mark(); }} style={inp} />
                    </div>
                    <div>
                      <label style={lbl}>Export Format</label>
                      <div style={{ position: "relative" }}>
                        <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                        <select value={exportFormatValue} onChange={e => { setExportFormat(e.target.value); mark(); }} style={{ ...inp, paddingRight: 28, appearance: "none", cursor: "pointer" }}>
                          <option value="csv">CSV</option>
                          <option value="xlsx">Excel (.xlsx)</option>
                          <option value="json">JSON</option>
                          <option value="pdf">PDF</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 9 }}>
                    <GhostBtn icon={Download} onClick={handleBackupExport}>Download Backup</GhostBtn>
                    <GhostBtn icon={RefreshCw} onClick={() => notify("Devices synced")}>Sync Devices</GhostBtn>
                  </div>
                </div>
              </SectionCard>

            </div>

            {/* ── Danger Zone ── */}
            <div style={{ background: "#fff", borderRadius: 16, border: `1.5px solid rgba(220,38,38,0.25)`, overflow: "hidden" }}>
              <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(220,38,38,0.12)", display: "flex", alignItems: "center", gap: 8, background: "#fef2f2" }}>
                <AlertTriangle size={14} color={C.red} />
                <span style={{ fontWeight: 700, fontSize: 13, color: C.red }}>Danger Zone</span>
              </div>
              <div style={{ padding: "18px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.primaryDark }}>Reset all application data</div>
                  <div style={{ fontSize: 11, color: C.outerGreen, marginTop: 3 }}>Permanently deletes all employees, attendance records, QR tokens, and audit logs.</div>
                </div>
                <button onClick={() => setShowReset(true)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: 9, border: `1.5px solid rgba(220,38,38,0.3)`, background: "#fef2f2", color: C.red, fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                  <Trash2 size={13} /> Reset Data
                </button>
              </div>
            </div>

          </div>
        </>
      </Authenticated>
      <AuthLoading><div style={{ padding: 20 }}>Loading…</div></AuthLoading>
      <Unauthenticated><div style={{ padding: 20 }}>Please sign in.</div></Unauthenticated>
    </>
  );
}
