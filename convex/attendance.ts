// convex/attendance.ts
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireIdentity } from "./auth";

// ─────────────────────────────────────────────────────────────
// Helper: today's date as "YYYY-MM-DD"
// ─────────────────────────────────────────────────────────────
function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

// ─────────────────────────────────────────────────────────────
// Helper: current time as "HH:MM"
// ─────────────────────────────────────────────────────────────
function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────
// Helper: compare "HH:MM" strings, returns true if a > b
// ─────────────────────────────────────────────────────────────
function timeAfter(a: string, b: string): boolean {
  const [ah, am] = a.split(":").map(Number);
  const [bh, bm] = b.split(":").map(Number);
  return ah * 60 + am > bh * 60 + bm;
}

function parseDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getDateRange(startDate: string, endDate: string): string[] {
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  const days: string[] = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    days.push(toISODate(d));
  }
  return days;
}

// ─────────────────────────────────────────────────────────────
// MUTATION: attendance:registerScan
// Public endpoint used by /checkin/[qrId]. Returns a structured
// status so the UI can distinguish success / already-checked-in
// / invalid / inactive cases cleanly.
// ─────────────────────────────────────────────────────────────
export const registerScan = mutation({
  args: {
    qrToken: v.string(),
    ipAddress: v.optional(v.string()),
    device: v.optional(v.string()),
  },
  handler: async (ctx, { qrToken, ipAddress, device }) => {
    // Never store the literal string "unknown" — keep empty and let UIs render "—".
    const ip = (ipAddress ?? "").trim();
    const dev = (device ?? "").trim();
    const today = todayISO();

    // 1. Resolve employee by token
    const employeeResult = await ctx.db
      .query("employees")
      .withIndex("by_qrToken", (q) => q.eq("qrToken", qrToken))
      .unique();

    if (!employeeResult) {
      await ctx.db.insert("auditLogs", {
        timestamp: Date.now(),
        actor: "System",
        action: `QR scan failed — unknown token`,
        type: "Attendance",
        level: "Warning",
        ipAddress: ip,
        status: "Blocked",
        detail: `Token: ${qrToken.slice(0, 12)}…`,
      });
      return {
        status: "error" as const,
        code: "INVALID" as const,
        message: "Invalid QR code.",
      };
    }

    // 2. Prevent duplicate check-in on the same day
    const existing = await ctx.db
      .query("attendanceLogs")
      .withIndex("by_date_and_employee", (q) =>
        q.eq("date", today).eq("employeeId", employeeResult._id)
      )
      .unique();

    if (existing) {
      return {
        status: "already_checked_in" as const,
        logId: existing._id,
        employeeName: employeeResult.name,
        staffId: employeeResult.staffId,
        date: existing.date,
        checkIn: existing.checkIn,
        attendanceStatus: existing.status,
      };
    }

    // 3. Read attendance cutoff from settings (default 09:00)
    const cutoffSetting = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "attendance_cutoff"))
      .unique();

    const cutoff: string =
      typeof cutoffSetting?.value === "string"
        ? cutoffSetting.value
        : "08:30";

    // 4. Determine status
    const checkIn = nowHHMM();
    const status = timeAfter(checkIn, cutoff) ? "Late" : "Present";

    // 5. Record attendance
    const logId = await ctx.db.insert("attendanceLogs", {
      employeeId: employeeResult._id,
      date: today,
      checkIn,
      status,
      ipAddress: ip,
      device: dev,
    });

    // 6. Audit trail
    await ctx.db.insert("auditLogs", {
      timestamp: Date.now(),
      actor: "System",
      action: `QR check-in for ${employeeResult.name} (${employeeResult.staffId})`,
      type: "Attendance",
      level: status === "Late" ? "Warning" : "Info",
      ipAddress: ip,
      status: "Success",
      detail: `Status: ${status}. Check-in time: ${checkIn}. Cutoff: ${cutoff}.`,
    });

    // 7. Notification if late
    if (status === "Late") {
      await ctx.db.insert("notifications", {
        title: "Late Check-In Detected",
        description: `${employeeResult.name} checked in at ${checkIn} — marked as Late.`,
        timestamp: Date.now(),
        level: "Warning",
        read: false,
      });
    }

    return {
      status: "checked_in" as const,
      logId,
      employeeName: employeeResult.name,
      staffId: employeeResult.staffId,
      date: today,
      checkIn,
      attendanceStatus: status,
    };
  },
});

// ─────────────────────────────────────────────────────────────
// QUERY: attendance:getSummary
// Returns today's Present/Late/Absent counts and per-department
// aggregates. Requires authentication.
// ─────────────────────────────────────────────────────────────
export const getSummary = query({
  args: {
    date: v.optional(v.string()), // defaults to today
  },
  handler: async (ctx, { date }) => {
    await requireIdentity(ctx);

    const targetDate = date ?? todayISO();

    // All employees
    const employees = await ctx.db.query("employees").collect();

    // All logs for the target date
    const logs = await ctx.db
      .query("attendanceLogs")
      .withIndex("by_date", (q) => q.eq("date", targetDate))
      .collect();

    const logMap = new Map(logs.map((l) => [l.employeeId, l]));

    // Global counts
    let present = 0, late = 0, absent = 0;
    for (const emp of employees) {
      const log = logMap.get(emp._id);
      if (!log || log.status === "Absent") absent++;
      else if (log.status === "Late") late++;
      else present++;
    }

    // Department aggregates
    const departments = await ctx.db.query("departments").collect();
    const deptNames = Array.from(
      new Set([
        ...departments.map((d) => d.name),
        ...employees.map((e) => (e as { departmentName?: string }).departmentName ?? "Unknown"),
      ])
    );
    const deptStats = deptNames.map((name) => {
      const deptEmployees = employees.filter(
        (e) => ((e as { departmentName?: string }).departmentName ?? "Unknown") === name
      );
      let dPresent = 0, dLate = 0, dAbsent = 0;
      for (const emp of deptEmployees) {
        const log = logMap.get(emp._id);
        if (!log || log.status === "Absent") dAbsent++;
        else if (log.status === "Late") dLate++;
        else dPresent++;
      }
      return {
        departmentName: name,
        total: deptEmployees.length,
        present: dPresent,
        late: dLate,
        absent: dAbsent,
        attendanceRate:
          deptEmployees.length > 0
            ? Math.round(((dPresent + dLate) / deptEmployees.length) * 100)
            : 0,
      };
    });

    return {
      date: targetDate,
      totalEmployees: employees.length,
      present,
      late,
      absent,
      attendanceRate:
        employees.length > 0
          ? Math.round(((present + late) / employees.length) * 100)
          : 0,
      byDepartment: deptStats,
    };
  },
});

export const getDailyRows = query({
  args: {
    date: v.optional(v.string()),
  },
  handler: async (ctx, { date }) => {
    await requireIdentity(ctx);
    const targetDate = date ?? todayISO();
    const employees = await ctx.db.query("employees").collect();
    const logs = await ctx.db
      .query("attendanceLogs")
      .withIndex("by_date", (q) => q.eq("date", targetDate))
      .collect();
    const logMap = new Map(logs.map((l) => [l.employeeId, l]));
    return employees.map((emp) => {
      const log = logMap.get(emp._id);
      return {
        employeeId: emp._id,
        staffId: emp.staffId,
        name: emp.name,
        department: (emp as { departmentName?: string }).departmentName ?? "Unknown",
        date: targetDate,
        checkIn: log?.checkIn ?? "—",
        status: log?.status ?? "Absent",
        ipAddress: log?.ipAddress || "—",
        device: log?.device || "—",
        avatar: emp.avatar,
      };
    });
  },
});

// ─────────────────────────────────────────────────────────────
// QUERY: reports:getWeeklyTrend
// Returns attendance % for each of the last 7 days.
// ─────────────────────────────────────────────────────────────
export const getWeeklyTrend = query({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);

    const employees = await ctx.db.query("employees").collect();
    const activeCount = employees.length;

    // Build last-7-days date array
    const days: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }

    const trend = await Promise.all(
      days.map(async (date) => {
        const logs = await ctx.db
          .query("attendanceLogs")
          .withIndex("by_date", (q) => q.eq("date", date))
          .collect();

        const attended = logs.filter(
          (l) => l.status === "Present" || l.status === "Late"
        ).length;

        return {
          date,
          attended,
          total: activeCount,
          percentage:
            activeCount > 0
              ? Math.round((attended / activeCount) * 100)
              : 0,
        };
      })
    );

    return trend;
  },
});

export const getRangeSummary = query({
  args: {
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, { startDate, endDate }) => {
    await requireIdentity(ctx);
    const days = getDateRange(startDate, endDate);
    const employees = await ctx.db.query("employees").collect();
    const departments = await ctx.db.query("departments").collect();
    const deptNames = Array.from(
      new Set([
        ...departments.map((d) => d.name),
        ...employees.map((e) => (e as { departmentName?: string }).departmentName ?? "Unknown"),
      ])
    );
    const deptEmployees = new Map(
      deptNames.map((name) => [
        name,
        employees.filter(
          (e) => ((e as { departmentName?: string }).departmentName ?? "Unknown") === name
        ),
      ])
    );
    const deptTotals = new Map(
      deptNames.map((name) => [
        name,
        {
          present: 0,
          late: 0,
          absent: 0,
          total: deptEmployees.get(name)?.length ?? 0,
        },
      ])
    );

    const daily: Array<{
      date: string;
      present: number;
      late: number;
      absent: number;
      attendanceRate: number;
    }> = [];

    let presentTotal = 0;
    let lateTotal = 0;
    let absentTotal = 0;

    for (const day of days) {
      const logs = await ctx.db
        .query("attendanceLogs")
        .withIndex("by_date", (q) => q.eq("date", day))
        .collect();
      const logMap = new Map(logs.map((l) => [l.employeeId, l]));

      let present = 0;
      let late = 0;
      let absent = 0;

      for (const emp of employees) {
        const log = logMap.get(emp._id);
        if (!log || log.status === "Absent") absent++;
        else if (log.status === "Late") late++;
        else present++;
      }

      presentTotal += present;
      lateTotal += late;
      absentTotal += absent;

      daily.push({
        date: day,
        present,
        late,
        absent,
        attendanceRate:
          employees.length > 0
            ? Math.round(((present + late) / employees.length) * 100)
            : 0,
      });

      for (const name of deptNames) {
        const deptEmps = deptEmployees.get(name) ?? [];
        let dPresent = 0;
        let dLate = 0;
        let dAbsent = 0;
        for (const emp of deptEmps) {
          const log = logMap.get(emp._id);
          if (!log || log.status === "Absent") dAbsent++;
          else if (log.status === "Late") dLate++;
          else dPresent++;
        }
        const stats = deptTotals.get(name);
        if (stats) {
          stats.present += dPresent;
          stats.late += dLate;
          stats.absent += dAbsent;
        }
      }
    }

    const totalEmployees = employees.length;
    const denominator = totalEmployees * (days.length || 1);
    const attendanceRate =
      totalEmployees > 0 && days.length > 0
        ? Math.round(((presentTotal + lateTotal) / denominator) * 100)
        : 0;

    const byDepartment = deptNames.map((name) => {
      const stats = deptTotals.get(name) ?? {
        present: 0,
        late: 0,
        absent: 0,
        total: 0,
      };
      const deptDenominator = stats.total * (days.length || 1);
      const rate =
        stats.total > 0 && days.length > 0
          ? Math.round(((stats.present + stats.late) / deptDenominator) * 100)
          : 0;
      return {
        departmentName: name,
        total: stats.total,
        present: stats.present,
        late: stats.late,
        absent: stats.absent,
        attendanceRate: rate,
        trend: 0,
      };
    });

    return {
      startDate,
      endDate,
      totalEmployees,
      present: presentTotal,
      late: lateTotal,
      absent: absentTotal,
      attendanceRate,
      daily,
      byDepartment,
    };
  },
});

export const getLateArrivalsRange = query({
  args: {
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, { startDate, endDate }) => {
    await requireIdentity(ctx);
    const days = getDateRange(startDate, endDate);
    const employees = await ctx.db.query("employees").collect();
    const empMap = new Map(employees.map((e) => [e._id, e]));
    const rows: Array<{
      date: string;
      staffId: string;
      name: string;
      department: string;
      checkIn: string;
    }> = [];

    for (const day of days) {
      const logs = await ctx.db
        .query("attendanceLogs")
        .withIndex("by_date", (q) => q.eq("date", day))
        .collect();
      for (const log of logs) {
        if (log.status !== "Late") continue;
        const emp = empMap.get(log.employeeId);
        if (!emp) continue;
        rows.push({
          date: day,
          staffId: emp.staffId,
          name: emp.name,
          department: (emp as { departmentName?: string }).departmentName ?? "Unknown",
          checkIn: log.checkIn,
        });
      }
    }

    return rows;
  },
});

export const getAbsenceReportRange = query({
  args: {
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, { startDate, endDate }) => {
    await requireIdentity(ctx);
    const days = getDateRange(startDate, endDate);
    const employees = await ctx.db.query("employees").collect();
    const rows: Array<{
      date: string;
      staffId: string;
      name: string;
      department: string;
    }> = [];

    for (const day of days) {
      const logs = await ctx.db
        .query("attendanceLogs")
        .withIndex("by_date", (q) => q.eq("date", day))
        .collect();
      const logMap = new Map(logs.map((l) => [l.employeeId, l]));
      for (const emp of employees) {
        const log = logMap.get(emp._id);
        if (!log || log.status === "Absent") {
          rows.push({
            date: day,
            staffId: emp.staffId,
            name: emp.name,
            department: (emp as { departmentName?: string }).departmentName ?? "Unknown",
          });
        }
      }
    }

    return rows;
  },
});
