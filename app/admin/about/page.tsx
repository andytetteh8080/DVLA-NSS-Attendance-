"use client";

import type { ElementType } from "react";
import {
  QrCode, ShieldCheck, Users,
  Phone, Globe, Mail, ChevronRight, Star,
  CheckCircle2, CalendarDays, Bell, Settings,
  FileText, TrendingUp, Lock, BadgeCheck,
} from "lucide-react";
import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

// ─── Tokens ───────────────────────────────────────────────────────────────────
const C = {
  primaryDark: "#0f172a",
  primary:     "#16a34a",
  outerGreen:  "#475569",
  surface:     "#f8fafc",
  surface2:    "#f1f5f9",
  border:      "#e2e8f0",
  amber:       "#d97706",
  amberBg:     "#fffbeb",
  amberBorder: "#fde68a",
};

const VERSION = "1.0.0";
const BUILD   = "2026.02.19";

const STACK = ["Next.js 15", "TypeScript", "Tailwind CSS", "Convex", "Lucide Icons", "Node.js"];

const FEATURES = [
  { icon: QrCode,       label:"QR-based Attendance",  desc:"Employees scan unique secure QR codes to check in and out instantly.", color:"#16a34a", bg:"#ecfdf5" },
  { icon: Users,        label:"Employee Management",  desc:"Add, edit, deactivate, and manage all staff records in one place.",    color:"#475569", bg:"#f1f5f9" },
  { icon: CalendarDays, label:"Attendance Logs",      desc:"Full check-in/out history with computed hours worked and statuses.",   color:"#16a34a", bg:"#ecfdf5" },
  { icon: ShieldCheck,  label:"Audit Trail",          desc:"Immutable log of all admin actions, auth events, and data changes.",   color:"#7c3aed", bg:"#f5f3ff" },
  { icon: Bell,         label:"Smart Notifications",  desc:"Configurable alerts via email, SMS, or push for key system events.",   color:"#d97706", bg:"#fffbeb" },
  { icon: Settings,     label:"Flexible Settings",    desc:"Customise attendance rules, security policies, and QR behaviour.",    color:"#475569", bg:"#f1f5f9" },
];

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ value, label, icon:Icon, accent }: { value:string; label:string; icon:ElementType; accent?:boolean }) {
  return (
    <div style={{ display:"flex",alignItems:"center",gap:14,padding:"16px 20px",borderRadius:14,background: accent ? "linear-gradient(135deg,#ecfdf5,#d1fae5)" : "#fff",border:`1px solid ${accent?"rgba(22,163,74,0.2)":C.border}`,flex:1 }}>
      <div style={{ width:40,height:40,borderRadius:11,background:accent?"rgba(22,163,74,0.15)":C.surface2,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
        <Icon size={17} color={C.primary} strokeWidth={2}/>
      </div>
      <div>
        <div style={{ fontSize:22,fontWeight:800,color:C.primaryDark,lineHeight:1,letterSpacing:"-0.03em" }}>{value}</div>
        <div style={{ fontSize:11,color:C.outerGreen,marginTop:3 }}>{label}</div>
      </div>
    </div>
  );
}

// ─── Feature Card ─────────────────────────────────────────────────────────────
function FeatureCard({ icon:Icon, label, desc, color, bg }: { icon:ElementType; label:string; desc:string; color:string; bg:string }) {
  return (
    <div style={{ display:"flex",gap:13,padding:"14px 16px",borderRadius:12,background:"#fff",border:`1px solid ${C.border}` }}>
      <div style={{ width:36,height:36,borderRadius:10,background:bg,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
        <Icon size={16} color={color}/>
      </div>
      <div>
        <div style={{ fontWeight:700,fontSize:12,color:C.primaryDark,marginBottom:3 }}>{label}</div>
        <div style={{ fontSize:11,color:C.outerGreen,lineHeight:1.6 }}>{desc}</div>
      </div>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────
function SectionCard({ title, subtitle, children }: { title:string; subtitle?:string; children:React.ReactNode }) {
  return (
    <div style={{ background:"#fff",borderRadius:16,border:`1px solid ${C.border}`,overflow:"hidden" }}>
      <div style={{ padding:"16px 20px",borderBottom:`1px solid ${C.surface2}` }}>
        <div style={{ fontWeight:700,fontSize:14,color:C.primaryDark }}>{title}</div>
        {subtitle && <div style={{ fontSize:11,color:C.outerGreen,marginTop:2 }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AboutPage() {
  // employees:list does not accept any arguments; pass an empty object
  const employees = useQuery(api.employees.list, {});
  const summary = useQuery(api.attendance.getSummary, { date: undefined });
  const notifications = useQuery(api.notifications.list, { limit: 50 });

  const stats = useMemo(() => {
    const employeeCount = employees?.length ?? 0;
    const attendanceRate = summary?.attendanceRate ?? 0;
    const notificationCount = notifications?.length ?? 0;
    return [
      { icon:Users,        value:String(employeeCount),    label:"Employees registered", accent:false },
      { icon:ShieldCheck,  value:`${attendanceRate}%`,     label:"Attendance compliance", accent:true  },
      { icon:Bell,         value:String(notificationCount),label:"Recent notifications", accent:false },
    ];
  }, [employees, summary, notifications]);

  return (
    <div style={{ display:"flex",flexDirection:"column",gap:22 }}>

      {/* ── Header ── */}
      <div style={{ display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:14 }}>
        <div>
          <div style={{ display:"flex",alignItems:"center",gap:9,marginBottom:6 }}>
            <div style={{ width:34,height:34,borderRadius:9,background:C.surface2,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center" }}>
              <QrCode size={16} color={C.primary}/>
            </div>
            <h1 style={{ fontSize:22,fontWeight:800,color:C.primaryDark,margin:0,letterSpacing:"-0.03em" }}>About AttendQR</h1>
          </div>
          <p style={{ fontSize:12,color:C.outerGreen,margin:0 }}>System information, feature overview, and team.</p>
        </div>
        <div style={{ display:"flex",gap:8 }}>
          <span style={{ display:"flex",alignItems:"center",gap:5,background:"#ecfdf5",border:"1px solid rgba(22,163,74,0.2)",borderRadius:100,padding:"5px 13px",fontSize:11,fontWeight:700,color:C.primary }}>
            <Star size={11}/> v{VERSION}
          </span>
          <span style={{ display:"flex",alignItems:"center",gap:5,background:C.surface2,border:`1px solid ${C.border}`,borderRadius:100,padding:"5px 13px",fontSize:11,fontWeight:600,color:C.outerGreen }}>
            Build {BUILD}
          </span>
        </div>
      </div>

      {/* ── App identity card ── */}
      <div style={{ background:"#fff",borderRadius:16,border:`1px solid ${C.border}`,padding:"24px 28px",display:"flex",alignItems:"center",gap:20,flexWrap:"wrap" }}>
        <div style={{ width:64,height:64,borderRadius:18,background:"#ecfdf5",border:"2px solid rgba(22,163,74,0.2)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
          <QrCode size={32} color={C.primary}/>
        </div>
        <div style={{ flex:1,minWidth:200 }}>
          <div style={{ fontSize:20,fontWeight:800,color:C.primaryDark,letterSpacing:"-0.03em",marginBottom:4 }}>AttendQR</div>
          <div style={{ fontSize:12,color:C.outerGreen,lineHeight:1.7,maxWidth:520 }}>
A secure, QR-driven attendance management system designed for DVLA NSS personnel.
Employees clock in instantly by scanning a unique QR code while administrator gain real-time oversight of attendance records, complete audit trails, and intelligent alerts for late arrivals and absences . The system streamlines workforce monitoring through a fast, reliable, and user-friendly digital platform.
          </div>
        </div>
        <div style={{ display:"flex",flexDirection:"column",gap:7 }}>
          <span style={{ display:"flex",alignItems:"center",gap:6,fontSize:11,color:C.primary,fontWeight:600 }}>
            <ShieldCheck size={12}/> No raw data embedded in QR codes
          </span>
          <span style={{ display:"flex",alignItems:"center",gap:6,fontSize:11,color:C.primary,fontWeight:600 }}>
            <Lock size={12}/> Tamper-proof audit logs
          </span>
          <span style={{ display:"flex",alignItems:"center",gap:6,fontSize:11,color:C.primary,fontWeight:600 }}>
            <TrendingUp size={12}/> Real-time attendance tracking
          </span>
        </div>
      </div>

      {/* ── Stats ── */}
      <div style={{ display:"flex",gap:12,flexWrap:"wrap" }}>
        {stats.map(s=><StatCard key={s.label} {...s}/>)}
      </div>

      {/* ── Two-col grid ── */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16 }}>

        {/* Features */}
        <SectionCard title="Core Features" subtitle="Everything included out of the box">
          <div style={{ padding:"16px",display:"flex",flexDirection:"column",gap:10 }}>
            {FEATURES.map(f=><FeatureCard key={f.label} {...f}/>)}
          </div>
        </SectionCard>

        {/* Right col */}
        <div style={{ display:"flex",flexDirection:"column",gap:16 }}>

          {/* Tech stack */}
          <SectionCard title="Tech Stack" subtitle="Technologies powering AttendQR">
            <div style={{ padding:"16px 20px",display:"flex",flexWrap:"wrap",gap:8 }}>
              {STACK.map(s=>(
                <span key={s} style={{ display:"flex",alignItems:"center",gap:5,padding:"5px 12px",borderRadius:8,background:C.surface2,border:`1px solid ${C.border}`,fontSize:12,fontWeight:600,color:C.primaryDark }}>
                  <CheckCircle2 size={11} color={C.primary}/>{s}
                </span>
              ))}
            </div>
          </SectionCard>

          {/* Team */}
          <SectionCard title="Built by" subtitle="Project leadership">
            <div style={{ padding:"16px 20px",display:"flex",flexDirection:"column",gap:12 }}>
              <div style={{ display:"flex",alignItems:"center",gap:12,padding:"10px 14px",borderRadius:11,background:"#fff",border:`1px solid ${C.border}` }}>
                <div style={{ width:36,height:36,borderRadius:10,background:"#0f172a",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,flexShrink:0 }}>
                  AT
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:12,fontWeight:700,color:C.primaryDark }}>Andrews Tetteh</div>
                  <div style={{ fontSize:11,color:C.outerGreen }}>Leader</div>
                </div>
                <BadgeCheck size={15} color={C.primary}/>
              </div>
            </div>
          </SectionCard>

          {/* Links */}
          <SectionCard title="Links & Support">
            <div style={{ padding:"6px 0" }}>
              {[
                { icon:Globe,    label:"Visit website",   sub:"https://www.dvla.gov.gh/", href:"https://www.dvla.gov.gh/" },
                { icon:Phone,    label:"Call",            sub:"+233 203 225 948",         href:"tel:+233203225948" },
                { icon:Mail,     label:"Contact support", sub:"info@dvla.gov.gh",         href:"mailto:info@dvla.gov.gh" },
                { icon:FileText, label:"Documentation",   sub:"AttendQR Docs",            href:"https://www.dvla.gov.gh/attendqr" },
              ].map((lk,i,arr)=>(
                <a
                  key={lk.label}
                  href={lk.href}
                  target={lk.href?.startsWith("http") ? "_blank" : undefined}
                  rel={lk.href?.startsWith("http") ? "noopener noreferrer" : undefined}
                  style={{ width:"100%",display:"flex",alignItems:"center",gap:12,padding:"12px 20px",textDecoration:"none",borderBottom: i<arr.length-1 ? `1px solid ${C.surface2}` : "none" }}
                >
                  <div style={{ width:32,height:32,borderRadius:9,background:C.surface2,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                    {(() => { const Icon = lk.icon; return <Icon size={14} color={C.outerGreen}/> })()}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:12,fontWeight:600,color:C.primaryDark }}>{lk.label}</div>
                    <div style={{ fontSize:10,color:C.outerGreen,wordBreak:"break-all" }}>{lk.sub}</div>
                  </div>
                  <ChevronRight size={14} color={C.border}/>
                </a>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* ── Security note ── */}
      <div style={{ background:"#ecfdf5",borderRadius:14,border:"1px solid rgba(22,163,74,0.2)",padding:"14px 20px",display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",justifyContent:"space-between" }}>
        <div style={{ display:"flex",alignItems:"center",gap:8 }}>
          <ShieldCheck size={16} color={C.primary}/>
          <span style={{ fontSize:12,fontWeight:600,color:C.primaryDark }}>Privacy & Security Commitment</span>
        </div>
        <span style={{ fontSize:11,color:C.outerGreen }}>No raw employee data is embedded in QR codes · All logs are immutable · Tokens expire automatically</span>
      </div>

      {/* ── Footer ── */}
      <div style={{ padding:"14px 20px",borderRadius:14,background:C.surface,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8 }}>
        <span style={{ fontSize:11,color:C.outerGreen }}>© 2026 AttendQR · v{VERSION} · Build {BUILD}</span>
        <span style={{ fontSize:11,color:C.outerGreen }}>Made with care for modern teams</span>
      </div>

    </div>
  );
}
