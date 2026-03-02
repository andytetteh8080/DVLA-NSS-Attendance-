import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin, requireIdentity } from "./auth";

// ─── Queries ──────────────────────────────────────────────────────────────────

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);
    return ctx.db.query("departments").order("asc").collect();
  },
});

// ─── Mutations ────────────────────────────────────────────────────────────────

export const ensure = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    await requireIdentity(ctx);

    const normalized = name.trim().replace(/\s+/g, " ");
    if (!normalized) throw new Error("Department name cannot be empty.");

    // Fast path: exact match via index
    const exact = await ctx.db
      .query("departments")
      .withIndex("by_name", (q) => q.eq("name", normalized))
      .unique();
    if (exact) return exact.name;

    // Slow path: case-insensitive match (scan)
    const all = await ctx.db.query("departments").collect();
    const match = all.find((d) => d.name.toLowerCase() === normalized.toLowerCase());
    if (match) return match.name;

    // Not found — create it
    await ctx.db.insert("departments", { name: normalized });
    return normalized;
  },
});

export const remove = mutation({
  args: { departmentName: v.string() },
  handler: async (ctx, { departmentName }) => {
    await requireAdmin(ctx);

    const normalized = departmentName.trim().replace(/\s+/g, " ");
    if (!normalized) throw new Error("Department name cannot be empty.");

    const employee = await ctx.db
      .query("employees")
      .withIndex("by_departmentName", (q) => q.eq("departmentName", normalized))
      .first();

    if (employee) throw new Error("Cannot delete a department that still has employees.");

    const dept = await ctx.db
      .query("departments")
      .withIndex("by_name", (q) => q.eq("name", normalized))
      .unique();
    if (dept) await ctx.db.delete(dept._id);
  },
});
