"use client";

import { useMemo, useRef, useState } from "react";
import {
  Users, UserPlus, Upload, Search, Building2, Mail, Phone,
  QrCode, Pencil, Trash2, CalendarDays, ChevronDown,
  X, Download, Shield,
  Copy, CheckCircle2, Save,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { DVLA_DEPARTMENT } from "../../../lib/dvlaDepartment";
import { C } from "../../../lib/tokens";
import { avatarColor } from "../../../lib/avatar";
import { getBaseUrl } from "../../../lib/baseUrl";
import type { Id } from "../../../lib/ids";

type EmployeeRecord = {
  _id: Id<"employees">;
  staffId: string;
  name: string;
  departmentName: string;
  email: string;
  phone: string;
  dateAdded: string;
  avatar: string;
  qrToken: string;
};

type Department = {
  _id: Id<"departments">;
  name: string;
};

type AddEmployeePayload = {
  name: string;
  email: string;
  phone: string;
  departmentName: string;
};

type AddEmployeeResult = {
  employeeId: Id<"employees">;
  staffId: string;
  qrToken: string;
};

// ─── Shared styles ────────────────────────────────────────────────────────────

const inputBase: React.CSSProperties = {
  padding: "9px 12px",
  borderRadius: 9,
  border: `1.5px solid ${C.border}`,
  background: "#fff",
  fontSize: 12.5,
  color: C.primaryDark,
  fontFamily: "inherit",
  outline: "none",
  width: "100%",
  boxSizing: "border-box",
  transition: "border-color 0.15s",
};

const labelBase: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: C.outerGreen,
  marginBottom: 5,
  display: "block",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(raw: string): string {
  const d = new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch { }
  try {
    const input = document.createElement("textarea");
    input.value = value;
    input.style.position = "fixed";
    input.style.opacity = "0";
    input.style.pointerEvents = "none";
    document.body.appendChild(input);
    input.focus();
    input.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(input);
    return ok;
  } catch {
    return false;
  }
}

// ─── Shared small components ──────────────────────────────────────────────────

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: "none", background: C.surface2, borderRadius: 7,
        width: 28, height: 28, cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <X size={13} color={C.outerGreen} />
    </button>
  );
}

function Avatar({ staffId, initials, size = 36 }: {
  staffId: string;
  initials: string;
  size?: number;
}) {
  return (
    <div style={{
      width: size, height: size, borderRadius: Math.round(size * 0.27),
      flexShrink: 0, background: avatarColor(staffId), color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.3, fontWeight: 700,
    }}>
      {initials}
    </div>
  );
}

function FormField({
  label, children,
}: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      <label style={labelBase}>{label}</label>
      {children}
    </div>
  );
}

// ─── QR Modal ────────────────────────────────────────────────────────────────

function QRModal({ emp, onClose }: { emp: EmployeeRecord; onClose: () => void }) {
  const url = `${getBaseUrl()}/checkin/${emp.qrToken}`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const ok = await copyText(url);
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleDownload() {
    const svg = svgRef.current;
    if (!svg) return;
    const svgString = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 512, 512);
      ctx.drawImage(img, 64, 64, 384, 384);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(pngBlob);
        a.download = `${emp.staffId}-qr.png`;
        a.click();
        URL.revokeObjectURL(a.href);
      }, "image/png");
      URL.revokeObjectURL(blobUrl);
    };
    img.src = blobUrl;
  }

  return (
    <Overlay onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: C.primaryDark }}>Employee QR Code</span>
          <CloseButton onClick={onClose} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar staffId={emp.staffId} initials={emp.avatar} size={42} />
          <div>
            <div style={{ fontWeight: 700, color: C.primaryDark, fontSize: 13 }}>{emp.name}</div>
            <div style={{ fontSize: 11, color: C.outerGreen }}>{emp.staffId}</div>
          </div>
        </div>
        <div style={{
          width: 180, height: 180, background: C.surface2, borderRadius: 12,
          border: `2px solid ${C.border}`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <QRCodeSVG ref={svgRef} value={url} size={160} level="H" includeMargin />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%" }}>
          <div style={{
            background: C.surface2, borderRadius: 9, padding: "8px 10px",
            fontSize: 10, fontFamily: "monospace", color: C.outerGreen,
            letterSpacing: "0.06em", border: `1px solid ${C.border}`,
            display: "flex", alignItems: "center", gap: 7,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1,
          }}>
            <Shield size={10} color={C.primary} />
            {url}
          </div>
          <button type="button" onClick={handleCopy} title={copied ? "Copied!" : "Copy link"} style={{
            border: "none", borderRadius: 8, padding: "6px 8px",
            background: copied ? "#ecfdf5" : C.surface2,
            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {copied ? <CheckCircle2 size={14} color={C.primary} /> : <Copy size={14} color={C.outerGreen} />}
          </button>
        </div>
        <button type="button" onClick={handleDownload} style={{
          width: "100%", padding: "10px", borderRadius: 10, border: "none",
          background: C.primary, color: "#fff", fontWeight: 700, fontSize: 12,
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
          fontFamily: "inherit",
        }}>
          <Download size={13} /> Download QR Code
        </button>
        <p style={{ margin: 0, fontSize: 10, color: C.outerGreen, textAlign: "center", lineHeight: 1.5 }}>
          Secure token only — no raw personal data embedded in payload.
        </p>
      </div>
    </Overlay>
  );
}

// ─── Edit Employee Modal ──────────────────────────────────────────────────────

type EditForm = {
  name: string;
  departmentName: string;
  email: string;
  phone: string;
};

type EditEmployeeModalProps = {
  emp: EmployeeRecord;
  departments: Department[];
  onClose: () => void;
  onSave: (id: Id<"employees">, payload: EditForm) => Promise<void>;
};

function EditEmployeeModal({ emp, departments, onClose, onSave }: EditEmployeeModalProps) {
  const [form, setForm] = useState<EditForm>({
    name: emp.name,
    departmentName: emp.departmentName,
    email: emp.email,
    phone: emp.phone ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const allDeptNames = useMemo(() => {
    const combined = [...DVLA_DEPARTMENT, ...departments.map((d) => d.name)];
    return Array.from(new Set(combined)).sort();
  }, [departments]);

  function setField(key: keyof EditForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
    setSaved(false);
  }

  const isDirty =
    form.name !== emp.name ||
    form.departmentName !== emp.departmentName ||
    form.email !== emp.email ||
    form.phone !== (emp.phone ?? "");

  const canSave = isDirty && form.name.trim() && form.email.trim() && form.departmentName && !saving;

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(emp._id, {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        departmentName: form.departmentName,
      });
      setSaved(true);
      setTimeout(() => onClose(), 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes.");
      setSaving(false);
    }
  }

  return (
    <Overlay onClose={onClose} width={420}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 9,
            background: "rgba(22,163,74,0.1)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Pencil size={15} color={C.primary} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 14, color: C.primaryDark }}>Edit Employee</div>
            <div style={{ fontSize: 10, color: C.outerGreen, fontWeight: 500 }}>{emp.staffId}</div>
          </div>
        </div>
        <CloseButton onClick={onClose} />
      </div>

      {/* Employee mini-preview */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "11px 14px", borderRadius: 11,
        background: C.surface2, border: `1px solid ${C.border}`,
        marginBottom: 20,
      }}>
        <Avatar staffId={emp.staffId} initials={getInitials(form.name || emp.name)} size={38} />
        <div>
          <div style={{ fontWeight: 700, fontSize: 13, color: C.primaryDark }}>{form.name || emp.name}</div>
          <div style={{ fontSize: 10, color: C.outerGreen }}>{form.departmentName || emp.departmentName}</div>
        </div>
        {isDirty && (
          <span style={{
            marginLeft: "auto", fontSize: 9, fontWeight: 800, letterSpacing: "0.08em",
            textTransform: "uppercase", padding: "3px 8px", borderRadius: 6,
            background: "rgba(234,179,8,0.12)", color: "#92400e", border: "1px solid rgba(234,179,8,0.3)",
          }}>
            Unsaved changes
          </span>
        )}
      </div>

      {/* Error */}
      {error && (
        <div style={{
          padding: "10px 14px", borderRadius: 10, marginBottom: 14,
          background: "#fef2f2", border: "1px solid rgba(220,38,38,0.2)",
          fontSize: 12, fontWeight: 600, color: "#dc2626",
        }}>
          {error}
        </div>
      )}

      {/* Fields */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <FormField label="Full Name *">
          <input
            style={{
              ...inputBase,
              borderColor: form.name !== emp.name ? C.primary : C.border,
            }}
            value={form.name}
            onChange={(e) => setField("name", e.target.value)}
            placeholder="Full name"
            autoFocus
          />
        </FormField>

        <FormField label="Department *">
          <div style={{ position: "relative" }}>
            <Building2 size={13} color={C.outerGreen} style={{
              position: "absolute", left: 10, top: "50%",
              transform: "translateY(-50%)", pointerEvents: "none", zIndex: 1,
            }} />
            <ChevronDown size={12} color={C.outerGreen} style={{
              position: "absolute", right: 10, top: "50%",
              transform: "translateY(-50%)", pointerEvents: "none", zIndex: 1,
            }} />
            <select
              style={{
                ...inputBase,
                paddingLeft: 30, paddingRight: 28, appearance: "none", cursor: "pointer",
                borderColor: form.departmentName !== emp.departmentName ? C.primary : C.border,
              }}
              value={form.departmentName}
              onChange={(e) => setField("departmentName", e.target.value)}
            >
              <option value="" disabled>Select department</option>
              {allDeptNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>
        </FormField>

        <FormField label="Email *">
          <input
            style={{
              ...inputBase,
              borderColor: form.email !== emp.email ? C.primary : C.border,
            }}
            type="email"
            value={form.email}
            onChange={(e) => setField("email", e.target.value)}
            placeholder="email@example.com"
          />
        </FormField>

        <FormField label="Phone">
          <input
            style={{
              ...inputBase,
              borderColor: form.phone !== (emp.phone ?? "") ? C.primary : C.border,
            }}
            type="tel"
            value={form.phone}
            onChange={(e) => setField("phone", e.target.value)}
            placeholder="+233 24 000 0000"
          />
        </FormField>
      </div>

      {/* Change summary */}
      {isDirty && (
        <div style={{
          marginTop: 14, padding: "10px 14px", borderRadius: 10,
          background: "rgba(22,163,74,0.06)", border: "1px solid rgba(22,163,74,0.18)",
          fontSize: 11, color: C.outerGreen, lineHeight: 1.6,
        }}>
          <strong style={{ display: "block", marginBottom: 4, fontSize: 10, letterSpacing: "0.07em", textTransform: "uppercase" }}>
            Changes to be saved:
          </strong>
          {form.name !== emp.name && <div>· Name: <strong style={{ color: C.primaryDark }}>{form.name}</strong></div>}
          {form.departmentName !== emp.departmentName && <div>· Department: <strong style={{ color: C.primaryDark }}>{form.departmentName}</strong></div>}
          {form.email !== emp.email && <div>· Email: <strong style={{ color: C.primaryDark }}>{form.email}</strong></div>}
          {form.phone !== (emp.phone ?? "") && <div>· Phone: <strong style={{ color: C.primaryDark }}>{form.phone || "(cleared)"}</strong></div>}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          style={{
            padding: "9px 18px", borderRadius: 9,
            border: `1.5px solid ${C.border}`, background: "#fff",
            color: C.primaryDark, fontSize: 12, fontWeight: 600,
            cursor: "pointer", fontFamily: "inherit",
          }}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!canSave}
          style={{
            padding: "9px 20px", borderRadius: 9, border: "none",
            background: saved ? "#16a34a" : !canSave ? C.border : C.primary,
            color: "#fff", fontSize: 12, fontWeight: 700,
            cursor: !canSave ? "not-allowed" : "pointer",
            transition: "background 0.15s",
            display: "flex", alignItems: "center", gap: 7,
            fontFamily: "inherit",
          }}
        >
          {saved
            ? <><CheckCircle2 size={13} /> Saved!</>
            : saving
              ? "Saving…"
              : <><Save size={13} /> Save Changes</>
          }
        </button>
      </div>
    </Overlay>
  );
}

// ─── Add Employee Modal ───────────────────────────────────────────────────────

type AddEmployeeForm = { name: string; departmentName: string; email: string; phone: string };

function AddEmployeeModal({
  departments, isLoadingDepartments, onClose, onAdd,
}: {
  departments: Department[];
  isLoadingDepartments: boolean;
  onClose: () => void;
  onAdd: (payload: AddEmployeePayload) => Promise<void>;
}) {
  const [form, setForm] = useState<AddEmployeeForm>({ name: "", departmentName: "", email: "", phone: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allDeptNames = useMemo(() => {
    const combined = [...DVLA_DEPARTMENT, ...departments.map((d) => d.name)];
    return Array.from(new Set(combined)).sort();
  }, [departments]);

  const canSubmit = Boolean(form.name.trim() && form.email.trim() && form.departmentName);

  function setField(key: keyof AddEmployeeForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleAdd() {
    if (!canSubmit || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await onAdd({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), departmentName: form.departmentName });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add employee.");
      setSubmitting(false);
    }
  }

  return (
    <Overlay onClose={onClose} width={380}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <span style={{ fontWeight: 800, fontSize: 15, color: C.primaryDark }}>Add New Employee</span>
        <CloseButton onClick={onClose} />
      </div>

      {error && (
        <div style={{
          padding: "10px 14px", borderRadius: 10, marginBottom: 14,
          background: "#fef2f2", border: "1px solid rgba(220,38,38,0.2)",
          fontSize: 12, fontWeight: 600, color: "#dc2626",
        }}>{error}</div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <FormField label="Full Name *">
          <input style={inputBase} value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder="e.g. Andy Smith" autoFocus />
        </FormField>
        <FormField label="Department *">
          <div style={{ position: "relative" }}>
            <Building2 size={13} color={C.outerGreen} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", zIndex: 1 }} />
            <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", zIndex: 1 }} />
            <select
              style={{ ...inputBase, paddingLeft: 30, paddingRight: 28, appearance: "none", cursor: "pointer" }}
              value={form.departmentName}
              onChange={(e) => setField("departmentName", e.target.value)}
            >
              <option value="" disabled>Select department</option>
              {allDeptNames.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>
        </FormField>
        <FormField label="Email *">
          <input style={inputBase} type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} placeholder="andy@example.com" />
        </FormField>
        <FormField label="Phone">
          <input style={inputBase} type="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="+233 24 000 0000" />
        </FormField>
      </div>

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
        <button type="button" onClick={onClose} style={{
          padding: "9px 18px", borderRadius: 9, border: `1px solid ${C.border}`,
          background: "#fff", color: C.primaryDark, fontSize: 12, fontWeight: 600,
          cursor: "pointer", fontFamily: "inherit",
        }}>
          Cancel
        </button>
        <button
          type="button"
          onClick={handleAdd}
          disabled={!canSubmit || isLoadingDepartments || submitting}
          style={{
            padding: "9px 18px", borderRadius: 9, border: "none",
            background: (!canSubmit || isLoadingDepartments || submitting) ? C.border : C.primary,
            color: "#fff", fontSize: 12, fontWeight: 700,
            cursor: (!canSubmit || isLoadingDepartments || submitting) ? "not-allowed" : "pointer",
            transition: "background 0.15s", fontFamily: "inherit",
          }}
        >
          {submitting ? "Adding…" : "Add Employee"}
        </button>
      </div>
    </Overlay>
  );
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

function DeleteModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <Overlay onClose={onCancel} width={320}>
      <div style={{ textAlign: "center" }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: "#fef2f2", border: "1px solid rgba(220,38,38,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 14px",
        }}>
          <Trash2 size={18} color={C.red} />
        </div>
        <div style={{ fontWeight: 700, fontSize: 14, color: C.primaryDark, marginBottom: 8 }}>Delete Employee?</div>
        <div style={{ fontSize: 12, color: C.outerGreen, marginBottom: 22, lineHeight: 1.55 }}>
          This will permanently remove the employee record and their QR code. This action cannot be undone.
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={onCancel} style={{
            flex: 1, padding: "9px", borderRadius: 9, border: `1px solid ${C.border}`,
            background: "#fff", color: C.primaryDark, fontSize: 12, fontWeight: 600,
            cursor: "pointer", fontFamily: "inherit",
          }}>Cancel</button>
          <button type="button" onClick={onConfirm} style={{
            flex: 1, padding: "9px", borderRadius: 9, border: "none",
            background: C.red, color: "#fff", fontSize: 12, fontWeight: 600,
            cursor: "pointer", fontFamily: "inherit",
          }}>Delete</button>
        </div>
      </div>
    </Overlay>
  );
}

// ─── Overlay wrapper ──────────────────────────────────────────────────────────

function Overlay({
  children, onClose, width = 320,
}: { children: React.ReactNode; onClose: () => void; width?: number }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 1000,
        background: "rgba(15,23,42,0.55)", backdropFilter: "blur(4px)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff", borderRadius: 20, padding: "28px 28px",
          width: "100%", maxWidth: width,
          boxShadow: "0 24px 64px rgba(0,0,0,0.18)",
          maxHeight: "90vh", overflowY: "auto",
          animation: "fadeUp 0.2s cubic-bezier(.16,1,.3,1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function EmployeesPage() {
  const [query, setQuery]               = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [qrEmp, setQrEmp]               = useState<EmployeeRecord | null>(null);
  const [showAdd, setShowAdd]           = useState(false);
  const [editEmp, setEditEmp]           = useState<EmployeeRecord | null>(null);
  const [deleteId, setDeleteId]         = useState<Id<"employees"> | null>(null);

  const employeesRaw   = useQuery(api.employees.list, {})       as EmployeeRecord[] | undefined;
  const departmentsRaw = useQuery(api.departments.list, {})     as Department[]     | undefined;
  const isLoadingDepartments = departmentsRaw === undefined;

  const employees   = useMemo(() => employeesRaw  ?? [], [employeesRaw]);
  const departments = useMemo(() => departmentsRaw ?? [], [departmentsRaw]);

  const addEmployee     = useMutation(api.employees.add);
  const updateEmployee  = useMutation(api.employees.update);
  const removeEmployee  = useMutation(api.employees.remove);
  const ensureDepartment = useMutation(api.departments.ensure);

  const departmentNames = useMemo(() => departments.map((d) => d.name), [departments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesSearch =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.staffId.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q);
      const matchesDept = departmentFilter === "all" || emp.departmentName === departmentFilter;
      return matchesSearch && matchesDept;
    });
  }, [employees, query, departmentFilter]);

  function handleDelete(id: Id<"employees">) {
    void removeEmployee({ employeeId: id });
    setDeleteId(null);
  }

  async function handleAddEmployee(payload: AddEmployeePayload): Promise<void> {
    await ensureDepartment({ name: payload.departmentName });
    const res = (await addEmployee(payload)) as unknown as AddEmployeeResult;
    const newEmp: EmployeeRecord = {
      _id: res.employeeId,
      staffId: res.staffId,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      departmentName: payload.departmentName,
      avatar: getInitials(payload.name),
      qrToken: res.qrToken,
      dateAdded: new Date().toISOString().slice(0, 10),
    };
    setShowAdd(false);
    setQrEmp(newEmp);
  }

  async function handleEditSave(id: Id<"employees">, payload: EditForm): Promise<void> {
    await ensureDepartment({ name: payload.departmentName });
    await updateEmployee({
      employeeId: id,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      departmentName: payload.departmentName,
    });
    // Modal closes itself after save animation
  }

  return (
    <>
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px) scale(0.98); }
          to   { opacity: 1; transform: none; }
        }
        .emp-row { transition: background 0.12s; }
        .emp-row:hover td { background: ${C.surface} !important; }
        .icon-btn {
          display: inline-flex; align-items: center; padding: 7px; border-radius: 8px;
          cursor: pointer; border: 1.5px solid ${C.border}; background: #fff;
          color: ${C.primaryDark}; transition: all 0.13s;
        }
        .icon-btn:hover { border-color: #94a3b8; background: #f8fafc; }
        .icon-btn.edit:hover { border-color: ${C.primary}; background: rgba(22,163,74,0.06); color: ${C.primary}; }
        .icon-btn.del { border-color: rgba(220,38,38,0.2); background: #fef2f2; color: ${C.red}; }
        .icon-btn.del:hover { border-color: #dc2626; background: #fee2e2; }
      `}</style>

      {/* Modals */}
      {qrEmp   && <QRModal emp={qrEmp} onClose={() => setQrEmp(null)} />}
      {showAdd && (
        <AddEmployeeModal
          departments={departments}
          isLoadingDepartments={isLoadingDepartments}
          onClose={() => setShowAdd(false)}
          onAdd={handleAddEmployee}
        />
      )}
      {editEmp && (
        <EditEmployeeModal
          emp={editEmp}
          departments={departments}
          onClose={() => setEditEmp(null)}
          onSave={handleEditSave}
        />
      )}
      {deleteId && (
        <DeleteModal
          onConfirm={() => handleDelete(deleteId)}
          onCancel={() => setDeleteId(null)}
        />
      )}

      {/* ── Page ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 9,
                background: C.surface2, border: `1px solid ${C.border}`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Users size={16} color={C.primary} />
              </div>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: C.primaryDark, margin: 0, letterSpacing: "-0.03em" }}>
                Employee Management
              </h1>
            </div>
            <p style={{ fontSize: 12, color: C.outerGreen, margin: 0 }}>
              Manage employee records and their QR codes linked to attendance.
            </p>
          </div>
          <div style={{ display: "flex", gap: 9 }}>
            <button type="button" style={{
              display: "flex", alignItems: "center", gap: 7,
              padding: "9px 15px", borderRadius: 9, cursor: "pointer",
              border: `1px solid ${C.border}`, background: "#fff",
              color: C.primaryDark, fontSize: 12, fontWeight: 600, fontFamily: "inherit",
            }}>
              <Upload size={13} /> Bulk Import
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              disabled={isLoadingDepartments}
              style={{
                display: "flex", alignItems: "center", gap: 7,
                padding: "9px 15px", borderRadius: 9,
                cursor: isLoadingDepartments ? "not-allowed" : "pointer",
                border: "none", background: C.primary, color: "#fff",
                fontSize: 12, fontWeight: 700,
                opacity: isLoadingDepartments ? 0.6 : 1, transition: "opacity 0.15s",
                fontFamily: "inherit",
              }}
            >
              <UserPlus size={13} /> Add Employee
            </button>
          </div>
        </div>

        {/* Table card */}
        <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${C.border}`, overflow: "hidden" }}>

          {/* Filters */}
          <div style={{
            padding: "16px 20px", borderBottom: `1px solid ${C.surface2}`,
            display: "flex", alignItems: "flex-end", flexWrap: "wrap", gap: 14,
          }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 5, flex: "1 1 220px", minWidth: 200 }}>
              <span style={{ ...labelBase, marginBottom: 0 }}>Search</span>
              <div style={{ position: "relative" }}>
                <Search size={13} color={C.outerGreen} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                <input
                  type="text" value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name, ID, or email…"
                  style={{ ...inputBase, paddingLeft: 30 }}
                />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <span style={{ ...labelBase, marginBottom: 0 }}>Department</span>
              <div style={{ position: "relative" }}>
                <Building2 size={13} color={C.outerGreen} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                <ChevronDown size={12} color={C.outerGreen} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  style={{ ...inputBase, paddingLeft: 30, paddingRight: 28, appearance: "none", width: 160, cursor: "pointer" }}
                >
                  <option value="all">All Departments</option>
                  {departmentNames.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </div>
            </div>
            <span style={{ marginLeft: "auto", fontSize: 11, color: C.outerGreen, alignSelf: "flex-end", paddingBottom: 2 }}>
              {filtered.length} of {employees.length} employees
            </span>
          </div>

          {/* Table */}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ background: C.surface, borderBottom: `1px solid ${C.border}` }}>
                  {["Employee", "Department", "Contact", "Added", "QR Code", "Actions"].map((h) => (
                    <th key={h} style={{
                      padding: "10px 16px", textAlign: "left",
                      fontSize: 10, fontWeight: 700,
                      letterSpacing: "0.10em", textTransform: "uppercase",
                      color: C.outerGreen, whiteSpace: "nowrap",
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "48px 20px", color: C.outerGreen, fontSize: 13 }}>
                      No employees match the current filters.
                    </td>
                  </tr>
                ) : filtered.map((emp, i) => (
                  <tr key={emp._id} className="emp-row" style={{ borderBottom: i < filtered.length - 1 ? `1px solid ${C.surface2}` : "none" }}>
                    {/* Employee */}
                    <td style={{ padding: "13px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                        <Avatar staffId={emp.staffId} initials={emp.avatar} size={36} />
                        <div>
                          <div style={{ fontWeight: 600, color: C.primaryDark }}>{emp.name}</div>
                          <div style={{ fontSize: 10, color: C.outerGreen, opacity: 0.7, marginTop: 1 }}>{emp.staffId}</div>
                        </div>
                      </div>
                    </td>
                    {/* Department */}
                    <td style={{ padding: "13px 16px" }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        padding: "3px 9px", borderRadius: 6,
                        background: C.surface2, color: C.primaryDark, fontSize: 11, fontWeight: 500,
                      }}>
                        <Building2 size={10} color={C.outerGreen} />
                        {emp.departmentName}
                      </span>
                    </td>
                    {/* Contact */}
                    <td style={{ padding: "13px 16px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.primaryDark }}>
                          <Mail size={10} color={C.outerGreen} /> {emp.email}
                        </span>
                        {emp.phone && (
                          <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: C.outerGreen }}>
                            <Phone size={10} color={C.outerGreen} /> {emp.phone}
                          </span>
                        )}
                      </div>
                    </td>
                    {/* Added */}
                    <td style={{ padding: "13px 16px" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, color: C.outerGreen, whiteSpace: "nowrap" }}>
                        <CalendarDays size={11} color={C.outerGreen} />
                        {formatDate(emp.dateAdded)}
                      </span>
                    </td>
                    {/* QR */}
                    <td style={{ padding: "13px 16px" }}>
                      <button type="button" onClick={() => setQrEmp(emp)} style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        padding: "6px 13px", borderRadius: 8, cursor: "pointer",
                        border: `1.5px solid ${C.border}`, background: "#fff",
                        color: C.primaryDark, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap",
                        fontFamily: "inherit",
                      }}>
                        <QrCode size={13} color={C.primary} /> View QR
                      </button>
                    </td>
                    {/* Actions */}
                    <td style={{ padding: "13px 16px" }}>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <button
                          type="button"
                          title="Edit employee"
                          className="icon-btn edit"
                          onClick={() => setEditEmp(emp)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          title="Delete employee"
                          className="icon-btn del"
                          onClick={() => setDeleteId(emp._id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div style={{
            padding: "12px 20px", borderTop: `1px solid ${C.surface2}`,
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <Shield size={12} color={C.outerGreen} />
            <span style={{ fontSize: 11, color: C.outerGreen }}>
              Each employee QR encodes a <strong>secure token only</strong> — no raw personal data is embedded in the QR payload.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}