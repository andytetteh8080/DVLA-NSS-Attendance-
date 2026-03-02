"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { C } from "../../../lib/tokens";

type ScanSuccess = {
    status: "checked_in" | "already_checked_in";
    logId: string;
    employeeName: string;
    staffId: string;
    date: string;
    checkIn: string;
    attendanceStatus: "Present" | "Late";
};

type ScanError = {
    status: "error";
    code: "INVALID" | "INTERNAL";
    message: string;
};

type ScanResult = ScanSuccess | ScanError;

// Shared styles matching codebase
const labelStyle: React.CSSProperties = {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase" as const,
    color: C.outerGreen,
};

const infoRowStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "12px 14px",
    background: "#fff",
    border: `1px solid ${C.border}`,
    borderRadius: 10,
};

export default function CheckinClient({
    qrToken,
    ipAddress,
    userAgent,
}: {
    qrToken: string;
    ipAddress?: string;
    userAgent?: string;
}) {
    const [result, setResult] = useState<ScanResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [animate, setAnimate] = useState(false);

    const registerScan = useMutation(api.attendance.registerScan);

    const deviceInfo = useMemo(() => {
        const ua =
            (userAgent && userAgent.trim()) ||
            (typeof navigator !== "undefined" ? navigator.userAgent : "");
        return (ua || "").slice(0, 200);
    }, [userAgent]);

    useEffect(() => {
        let cancelled = false;
        async function run() {
            try {
                const res = (await registerScan({
                    qrToken,
                    ipAddress: ipAddress?.trim() || undefined,
                    device: deviceInfo || undefined,
                })) as ScanResult;
                if (!cancelled) setResult(res);
            } catch {
                if (!cancelled) setResult({ status: "error", code: "INTERNAL", message: "" });
            } finally {
                if (!cancelled) {
                    setLoading(false);
                    setTimeout(() => setAnimate(true), 30);
                }
            }
        }
        void run();
        return () => { cancelled = true; };
    }, [deviceInfo, ipAddress, qrToken, registerScan]);

    const isSuccess = result !== null && result.status !== "error";
    const isError = result?.status === "error";

    let title = "";
    let detail = "";
    let attendanceStatus: ScanSuccess["attendanceStatus"] | null = null;
    let staffId = "";
    let employeeName = "";
    let checkIn = "";
    let date = "";

    if (result) {
        if (result.status !== "error") {
            title = result.status === "checked_in" ? "You're checked in" : "Already checked in";
            detail = result.status === "checked_in"
                ? `Welcome, ${result.employeeName}, to DVLA. Your attendance has been recorded at ${result.checkIn}.`
                : `Hi ${result.employeeName}, you already checked in at ${result.checkIn} on ${result.date}.`;
            attendanceStatus = result.attendanceStatus;
            staffId = result.staffId;
            employeeName = result.employeeName;
            checkIn = result.checkIn;
            date = result.date;
        } else {
            title = result.code === "INVALID" ? "Invalid QR code" : "Something went wrong";
            detail = result.code === "INVALID"
                ? "This QR code could not be recognised or may have expired. Please contact your HR administrator."
                : "An unexpected error occurred. Please try again or contact your system administrator.";
        }
    }

    return (
        <>
            <style>{`
        .ck-spinner {
          width: 56px; height: 56px;
          border-radius: 50%;
          border: 3px solid ${C.primaryLight};
          border-top-color: ${C.primary};
          animation: ck-spin 0.75s linear infinite;
        }
        @keyframes ck-spin { to { transform: rotate(360deg); } }
        .ck-icon { opacity: 0; transform: scale(0.5); transition: opacity 0.35s, transform 0.35s; }
        .ck-icon.show { opacity: 1; transform: scale(1); }
      `}</style>
            <main style={{
                minHeight: "100vh",
                display: "flex",
                flexDirection: "column",
                background: C.surface,
                fontFamily: "inherit",
            }}>
                {/* Header */}
                <header style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "16px 20px",
                    borderBottom: `1px solid ${C.border}`,
                    background: "#fff",
                }}>
                    <img
                        src="https://www.dvla.gov.gh/images/new_logo.png"
                        alt="DVLA"
                        style={{ width: 48, height: "auto", objectFit: "contain" }}
                    />
                    <span style={{ ...labelStyle, fontSize: 14, fontWeight: 800 }}>DVLA NSSA</span>
                </header>

                {/* Main content - centered */}
                <div style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    padding: "24px 20px 32px",
                    maxWidth: 420,
                    margin: "0 auto",
                    width: "100%",
                }}>
                    {/* Circle with icon */}
                    <div style={{
                        width: 200,
                        height: 200,
                        borderRadius: "50%",
                        background: "#fff",
                        border: `2px solid ${loading ? C.border : isSuccess ? C.primaryLight : "#fca5a5"}`,
                        boxShadow: loading ? "0 4px 20px rgba(0,0,0,0.06)" : isSuccess ? "0 0 0 10px #ecfdf5, 0 4px 20px rgba(22,163,74,0.12)" : "0 0 0 10px #fef2f2, 0 4px 20px rgba(220,38,38,0.08)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: 28,
                        transition: "border-color 0.3s, box-shadow 0.3s",
                    }}>
                        {loading ? (
                            <div className="ck-spinner" />
                        ) : (
                            <div className={`ck-icon${animate ? " show" : ""}`} style={{ display: "flex" }}>
                                {isSuccess ? (
                                    <svg width={72} height={72} viewBox="0 0 72 72" fill="none">
                                        <circle cx="36" cy="36" r="36" fill="#f0fdf4" />
                                        <polyline points="19 37 31 49 54 24" stroke={C.primary} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                ) : (
                                    <svg width={72} height={72} viewBox="0 0 72 72" fill="none">
                                        <circle cx="36" cy="36" r="36" fill="#fef2f2" />
                                        <line x1="23" y1="23" x2="49" y2="49" stroke={C.red} strokeWidth="5" strokeLinecap="round" />
                                        <line x1="49" y1="23" x2="23" y2="49" stroke={C.red} strokeWidth="5" strokeLinecap="round" />
                                    </svg>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Status badge */}
                    {!loading && animate && (
                        <div style={{ marginBottom: 24 }}>
                            {attendanceStatus && (
                                <span style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 8,
                                    padding: "10px 20px",
                                    borderRadius: 100,
                                    fontSize: 14,
                                    fontWeight: 700,
                                    background: attendanceStatus === "Late" ? "#fef3c7" : "#ecfdf5",
                                    color: attendanceStatus === "Late" ? "#b45309" : C.primary,
                                    border: `2px solid ${attendanceStatus === "Late" ? "#f59e0b" : "rgba(22,163,74,0.3)"}`,
                                }}>
                                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: "currentColor" }} />
                                    {attendanceStatus}
                                </span>
                            )}
                            {isError && (
                                <span style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 6,
                                    padding: "6px 14px",
                                    borderRadius: 100,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    background: "#fef2f2",
                                    color: C.red,
                                    border: "1px solid #fecaca",
                                }}>
                                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: "currentColor" }} />
                                    Check-in Failed
                                </span>
                            )}
                        </div>
                    )}

                    {/* Panel content */}
                    <div style={{
                        width: "100%",
                        opacity: !loading && animate ? 1 : 0,
                        transform: !loading && animate ? "translateY(0)" : "translateY(12px)",
                        transition: "opacity 0.4s, transform 0.4s",
                        textAlign: "center",
                    }}>
                        {loading ? (
                            <div>
                                <p style={{ fontSize: 15, fontWeight: 700, color: C.primaryDark, marginBottom: 4 }}>Checking you in…</p>
                                <p style={{ fontSize: 13, color: C.outerGreen }}>Please wait a moment</p>
                            </div>
                        ) : (
                            <>
                                {isSuccess && (
                                    <p style={{ marginBottom: 12 }}>
                                        <span style={{ fontSize: 24, fontWeight: 700, color: C.primary }}>Welcome</span>
                                        <span style={{ fontSize: 24, fontWeight: 700, color: C.primaryDark }}>, {employeeName}</span>
                                    </p>
                                )}
                                <h1 style={{
                                    fontSize: 24,       
                                    fontWeight: 800,
                                    color: C.primaryDark,
                                    marginBottom: 12,
                                    lineHeight: 1.3,
                                }}>
                                    {title}
                                </h1>
                                <p style={{
                                    fontSize: 13,
                                    color: C.outerGreen,
                                    lineHeight: 1.6,
                                    marginBottom: 32,
                                }}>
                                    {detail}
                                </p>

                                {isSuccess && (
                                    <div style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: 12,
                                        marginBottom: 28,
                                        marginTop: 8,
                                        textAlign: "left",
                                    }}>
                                        <div style={infoRowStyle}>
                                            <div style={{ width: 36, height: 36, borderRadius: 8, background: "#ecfdf5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={C.primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
                                                </svg>
                                            </div>
                                            <div>
                                                <div style={{ ...labelStyle, marginBottom: 2 }}>Check-in Time</div>
                                                <div style={{ fontSize: 14, fontWeight: 600, color: C.primaryDark }}>{checkIn}</div>
                                            </div>
                                        </div>
                                        <div style={infoRowStyle}>
                                            <div style={{ width: 36, height: 36, borderRadius: 8, background: C.surface2, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <rect x="3" y="4" width="18" height="18" rx="2" />
                                                    <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                                                </svg>
                                            </div>
                                            <div>
                                                <div style={{ ...labelStyle, marginBottom: 2 }}>Date</div>
                                                <div style={{ fontSize: 14, fontWeight: 600, color: C.primaryDark }}>{date}</div>
                                            </div>
                                        </div>
                                        <div style={infoRowStyle}>
                                            <div style={{ width: 36, height: 36, borderRadius: 8, background: C.amberBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={C.amber} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                                                </svg>
                                            </div>
                                            <div>
                                                <div style={{ ...labelStyle, marginBottom: 2 }}>NSS ID</div>
                                                <div style={{ fontSize: 14, fontWeight: 600, color: C.primaryDark }}>{staffId}</div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <p style={{
                                    fontSize: 11,
                                    color: C.outerGreen,
                                    lineHeight: 1.5,
                                    paddingTop: 16,
                                    borderTop: `1px solid ${C.border}`,
                                }}>
                                    Scan your badge QR code to check in.<br />
                                    For issues, contact your HR or system administrator.
                                </p>
                            </>
                        )}
                    </div>
                </div>
            </main>
        </>
    );
}
