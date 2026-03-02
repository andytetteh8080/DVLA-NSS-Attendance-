import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin, requireIdentity } from "./auth";

export const list = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { limit }) => {
    await requireIdentity(ctx);
    return ctx.db
      .query("notifications")
      .withIndex("by_timestamp")
      .order("desc")
      .take(limit ?? 50);
  },
});

export const markRead = mutation({
  args: {
    id: v.id("notifications"),
    read: v.boolean(),
  },
  handler: async (ctx, { id, read }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(id, { read });
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_read", (q) => q.eq("read", false))
      .collect();
    for (const n of unread) {
      await ctx.db.patch(n._id, { read: true });
    }
  },
});
