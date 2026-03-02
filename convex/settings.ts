import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getActorLabel, requireAdmin, requireIdentity } from "./auth";

// ─── Types ────────────────────────────────────────────────────────────────────

type Category = "Notifications" | "Security" | "Attendance" | "Org";

const categoryValidator = v.union(
  v.literal("Notifications"),
  v.literal("Security"),
  v.literal("Attendance"),
  v.literal("Org")
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function inferCategory(key: string): Category {
  if (key.startsWith("org_") || key.startsWith("data_")) return "Org";
  if (key.startsWith("attendance_")) return "Attendance";
  if (key.startsWith("security_") || key.startsWith("qr_")) return "Security";
  if (key.startsWith("notifications_") || key.startsWith("alerts_") || key.startsWith("quiet_")) return "Notifications";
  throw new Error(`Cannot infer category for key "${key}". Pass category explicitly.`);
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export const getAll = query({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);
    return ctx.db.query("settings").collect();
  },
});

export const getByCategory = query({
  args: { category: categoryValidator },
  handler: async (ctx, { category }) => {
    await requireIdentity(ctx);
    const all = await ctx.db.query("settings").collect();
    return all.filter((s) => s.category === category);
  },
});

// ─── Mutations ────────────────────────────────────────────────────────────────

export const update = mutation({
  args: {
    key: v.string(),
    value: v.any(),
    category: v.optional(categoryValidator),
  },
  handler: async (ctx, { key, value, category }) => {
    const identity = await requireAdmin(ctx);

    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();

    const oldValue = existing?.value;

    if (existing) {
      await ctx.db.patch(existing._id, {
        value,
        ...(category ? { category } : {}),
      });
    } else {
      const resolvedCategory = category ?? inferCategory(key);
      await ctx.db.insert("settings", { key, value, category: resolvedCategory });
    }

    await ctx.db.insert("auditLogs", {
      timestamp: Date.now(),
      actor: getActorLabel(identity as unknown as Record<string, unknown>, true),
      action: `Setting updated: ${key}`,
      type: "Settings",
      level: "Info",
      ipAddress: "server",
      status: "Success",
      detail: `Old: ${JSON.stringify(oldValue)} → New: ${JSON.stringify(value)}`,
    });
  },
});

export const bulkUpdate = mutation({
  args: {
    updates: v.array(
      v.object({
        key: v.string(),
        value: v.any(),
        category: v.optional(categoryValidator),
      })
    ),
  },
  handler: async (ctx, { updates }) => {
    const identity = await requireAdmin(ctx);
    const changed: string[] = [];

    for (const { key, value, category } of updates) {
      const existing = await ctx.db
        .query("settings")
        .withIndex("by_key", (q) => q.eq("key", key))
        .unique();

      const oldValue = existing?.value;
      const sameValue = JSON.stringify(oldValue) === JSON.stringify(value);

      if (existing) {
        await ctx.db.patch(existing._id, {
          value,
          ...(category ? { category } : {}),
        });
      } else {
        const resolvedCategory = category ?? inferCategory(key);
        await ctx.db.insert("settings", { key, value, category: resolvedCategory });
      }

      if (!sameValue) changed.push(key);
    }

    if (changed.length > 0) {
      const keyList = changed.slice(0, 8).join(", ");
      const extra = changed.length > 8 ? ` +${changed.length - 8} more` : "";
      await ctx.db.insert("auditLogs", {
        timestamp: Date.now(),
        actor: getActorLabel(identity as unknown as Record<string, unknown>, true),
        action: `Settings updated (${changed.length})`,
        type: "Settings",
        level: "Info",
        ipAddress: "server",
        status: "Success",
        detail: `Keys: ${keyList}${extra}`,
      });
    }
  },
});

export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const defaults: Array<{ key: string; value: unknown; category: Category }> = [
      // Org
      { key: "org_name",                    value: "DVLA NSSA",         category: "Org" },
      { key: "org_timezone",                value: "Africa/Accra",       category: "Org" },
      { key: "org_date_format",             value: "DD/MM/YYYY",         category: "Org" },
      { key: "data_retention_days",         value: "365",                category: "Org" },
      { key: "data_backup_frequency",       value: "daily",              category: "Org" },
      { key: "data_backup_time",            value: "02:00",              category: "Org" },
      { key: "data_export_format",          value: "csv",                category: "Org" },
      // Attendance
      { key: "attendance_work_start",       value: "08:00",              category: "Attendance" },
      { key: "attendance_work_end",         value: "17:00",              category: "Attendance" },
      { key: "attendance_cutoff",           value: "08:30",              category: "Attendance" },
      { key: "attendance_late_window",      value: "15",                 category: "Attendance" },
      { key: "attendance_weekends",         value: false,                category: "Attendance" },
      // Notifications
      { key: "quiet_hours_enabled",         value: true,                 category: "Notifications" },
      { key: "quiet_hours_start",           value: "20:00",              category: "Notifications" },
      { key: "quiet_hours_end",             value: "07:00",              category: "Notifications" },
      { key: "notifications_email_enabled", value: true,                 category: "Notifications" },
      { key: "notifications_sms_enabled",   value: false,                category: "Notifications" },
      { key: "notifications_push_enabled",  value: true,                 category: "Notifications" },
      { key: "notifications_alert_email",   value: "alerts@dvla.gov.gh", category: "Notifications" },
      { key: "notifications_digest",        value: "daily",              category: "Notifications" },
      { key: "alerts_late_enabled",         value: true,                 category: "Notifications" },
      { key: "alerts_offline_enabled",      value: true,                 category: "Notifications" },
      { key: "alerts_audit_enabled",        value: true,                 category: "Notifications" },
      { key: "alerts_qr_enabled",           value: true,                 category: "Notifications" },
      { key: "alerts_absent_enabled",       value: false,                category: "Notifications" },
      // Security
      { key: "security_two_factor",         value: true,                 category: "Security" },
      { key: "security_ip_lock",            value: false,                category: "Security" },
      { key: "security_session_hours",      value: "8",                  category: "Security" },
      { key: "qr_token_expiry_days",        value: "90",                 category: "Security" },
      { key: "qr_auto_regenerate",          value: false,                category: "Security" },
      { key: "qr_strategy",                value: "encrypted",           category: "Security" },
    ];

    for (const d of defaults) {
      const exists = await ctx.db
        .query("settings")
        .withIndex("by_key", (q) => q.eq("key", d.key))
        .unique();
      if (!exists) {
        await ctx.db.insert("settings", d);
      }
    }
  },
});
