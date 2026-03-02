import { mutation } from "./_generated/server";
import { requireAdmin, getActorLabel } from "./auth";

// MUTATION: admin:resetData
// Danger-zone helper to wipe core collections. Intended for development/demo.
export const resetData = mutation({
    args: {},
    handler: async (ctx) => {
        const identity = await requireAdmin(ctx);

        const tables = ["attendanceLogs", "employees", "departments", "notifications", "auditLogs"] as const;

        for (const table of tables) {
            const docs = await ctx.db.query(table).collect();
            for (const doc of docs) {
                await ctx.db.delete(doc._id);
            }
        }

        await ctx.db.insert("auditLogs", {
            timestamp: Date.now(),
            actor: getActorLabel(identity as unknown as Record<string, unknown>, true),
            action: "All application data reset",
            type: "Data",
            level: "Warning",
            ipAddress: "server",
            status: "Success",
            detail: "Collections cleared: employees, attendanceLogs, departments, notifications, auditLogs.",
        });
    },
});

