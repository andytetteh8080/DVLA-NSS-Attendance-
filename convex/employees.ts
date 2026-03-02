// convex/employees.ts
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getActorLabel, requireAdmin, requireIdentity } from "./auth";

// Helper: generate a NSSA-prefixed token
// Convex actions can use crypto; in a mutation we build a
// pseudo-unique string from timestamp + random.
function generateQRToken(): string {
  const rand = Math.random().toString(36).slice(2, 10).toUpperCase();
  return `nssa-${Date.now()}-${rand}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// QUERY: employees:list
// Returns all employees joined with their department name.
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);

    const allEmployees = await ctx.db.query("employees").collect();

    return allEmployees.map((emp) => ({
      ...emp,
      departmentName: (emp as { departmentName?: string }).departmentName ?? "Unknown",
    }));
  },
});

// MUTATION: employees:add
// Admin-only. Auto-generates qrToken, avatar, staffId.
export const add = mutation({
  args: {
    staffId: v.optional(v.string()),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    departmentName: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await requireAdmin(ctx);

    const name = args.name.trim().replace(/\s+/g, " ");
    const email = args.email.trim().toLowerCase();
    const phone = args.phone.trim();

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new Error("Invalid email address.");
    }

    // Prevent duplicate email
    const existing = await ctx.db
      .query("employees")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();

    if (existing) {
      throw new Error(`An employee with email ${email} already exists.`);
    }

    let staffId = args.staffId;
    if (staffId) {
      const existingStaffId = await ctx.db
        .query("employees")
        .withIndex("by_staffId", (q) => q.eq("staffId", staffId!))
        .unique();
      if (existingStaffId) {
        throw new Error(`An employee with staff ID ${staffId} already exists.`);
      }
    } else {
      const count = (await ctx.db.query("employees").collect()).length;
      staffId = `DVLA-NSS-${String(count + 1).padStart(3, "0")}`;
    }

    const qrToken = generateQRToken();
    const avatar = getInitials(name);
    const dateAdded = new Date().toISOString().slice(0, 10);

    const departmentName = args.departmentName.trim().replace(/\s+/g, " ");
    if (!departmentName) throw new Error("Department name cannot be empty.");
    const existingDept = await ctx.db
      .query("departments")
      .withIndex("by_name", (q) => q.eq("name", departmentName))
      .unique();
    if (!existingDept) {
      await ctx.db.insert("departments", { name: departmentName });
    }

    const employeeId = await ctx.db.insert("employees", {
      staffId: staffId!,
      name,
      email,
      phone,
      departmentName,
      status: "Active",
      avatar,
      qrToken,
      dateAdded,
    });

    // Audit
    await ctx.db.insert("auditLogs", {
      timestamp: Date.now(),
      actor: getActorLabel(identity as unknown as Record<string, unknown>, true),
      action: `New employee added: ${name} (${staffId})`,
      type: "Data",
      level: "Info",
      ipAddress: "server",
      status: "Success",
      detail: `Email: ${email}. Department: ${departmentName}.`,
    });

    return { employeeId, staffId, qrToken };
  },
});

export const remove = mutation({
  args: {
    employeeId: v.id("employees"),
  },
  handler: async (ctx, { employeeId }) => {
    const identity = await requireAdmin(ctx);
    const emp = await ctx.db.get(employeeId);
    if (!emp) throw new Error("Employee not found.");
    await ctx.db.delete(employeeId);
    await ctx.db.insert("auditLogs", {
      timestamp: Date.now(),
      actor: getActorLabel(identity as unknown as Record<string, unknown>, true),
      action: `Employee deleted: ${emp.staffId}`,
      type: "Data",
      level: "Warning",
      ipAddress: "server",
      status: "Success",
      detail: `Employee: ${emp.name}`,
    });
  },
});

// MUTATION: employees:update
// Admin-only. Update basic employee fields (name, email, phone, department).
export const update = mutation({
  args: {
    employeeId: v.id("employees"),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    departmentName: v.string(),
  },
  handler: async (ctx, { employeeId, name, email, phone, departmentName }) => {
    const identity = await requireAdmin(ctx);

    const existing = await ctx.db.get(employeeId);
    if (!existing) throw new Error("Employee not found.");

    const trimmedName = name.trim().replace(/\s+/g, " ");
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      throw new Error("Invalid email address.");
    }

    // Prevent duplicate email (excluding current employee)
    const emailOwner = await ctx.db
      .query("employees")
      .withIndex("by_email", (q) => q.eq("email", trimmedEmail))
      .unique();

    if (emailOwner && emailOwner._id !== employeeId) {
      throw new Error(`An employee with email ${trimmedEmail} already exists.`);
    }

    const normalizedDept = departmentName.trim().replace(/\s+/g, " ");
    if (!normalizedDept) throw new Error("Department name cannot be empty.");

    const existingDept = await ctx.db
      .query("departments")
      .withIndex("by_name", (q) => q.eq("name", normalizedDept))
      .unique();

    if (!existingDept) {
      await ctx.db.insert("departments", { name: normalizedDept });
    }

    await ctx.db.patch(employeeId, {
      name: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      departmentName: normalizedDept,
    });

    await ctx.db.insert("auditLogs", {
      timestamp: Date.now(),
      actor: getActorLabel(identity as unknown as Record<string, unknown>, true),
      action: `Employee updated: ${(existing as { staffId?: string }).staffId ?? "Unknown"}`,
      type: "Data",
      level: "Info",
      ipAddress: "server",
      status: "Success",
      detail: `Fields updated for ${trimmedName}.`,
    });
  },
});

export const regenerateToken = mutation({
  args: {
    employeeId: v.id("employees"),
  },
  handler: async (ctx, { employeeId }) => {
    const identity = await requireAdmin(ctx);
    const emp = await ctx.db.get(employeeId);
    if (!emp) throw new Error("Employee not found.");
    const qrToken = generateQRToken();
    await ctx.db.patch(employeeId, { qrToken });
    await ctx.db.insert("auditLogs", {
      timestamp: Date.now(),
      actor: getActorLabel(identity as unknown as Record<string, unknown>, true),
      action: `QR token regenerated for ${emp.staffId}`,
      type: "Settings",
      level: "Warning",
      ipAddress: "server",
      status: "Success",
      detail: `Employee: ${emp.name}`,
    });
    await ctx.db.insert("notifications", {
      title: "QR Token Regenerated",
      description: `QR token regenerated for ${emp.name} (${emp.staffId}).`,
      timestamp: Date.now(),
      level: "Warning",
      read: false,
    });
    return { qrToken };
  },
});
