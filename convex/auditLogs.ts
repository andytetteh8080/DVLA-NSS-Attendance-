import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin, requireIdentity } from "./auth";

export const list = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { limit }) => {
    await requireIdentity(ctx);
    const rows = await ctx.db
      .query("auditLogs")
      .withIndex("by_timestamp")
      .order("desc")
      .take(limit ?? 200);
    return rows;
  },
});

export const logWebhookEvent = mutation({
  args: {
    actor: v.string(),
    action: v.string(),
    role: v.optional(v.string()),
  },
  handler: async (ctx, { actor, action, role }) => {
    await ctx.db.insert("auditLogs", {
      timestamp: Date.now(),
      actor,
      action,
      type: "Auth",
      level: "Info",
      ipAddress: "webhook",
      status: "Success",
      detail: role ? `Role: ${role}` : "",
    });
  },
});

export const addManual = mutation({
  args: {
    actor: v.string(),
    action: v.string(),
    type: v.union(
      v.literal("Auth"),
      v.literal("Attendance"),
      v.literal("Data"),
      v.literal("Settings")
    ),
    level: v.union(
      v.literal("Info"),
      v.literal("Warning"),
      v.literal("Critical")
    ),
    ipAddress: v.optional(v.string()),
    status: v.union(v.literal("Success"), v.literal("Blocked")),
    detail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.insert("auditLogs", {
      timestamp: Date.now(),
      actor: args.actor,
      action: args.action,
      type: args.type,
      level: args.level,
      ipAddress: args.ipAddress ?? "server",
      status: args.status,
      detail: args.detail ?? "",
    });
  },
});
