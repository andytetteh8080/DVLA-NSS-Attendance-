import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";
import { Webhook } from "svix"; // npm install svix

// ----- Types from Clerk -----
interface ClerkUserData {
  id: string;
  email_addresses: Array<{ email_address: string; id: string }>;
  first_name: string | null;
  last_name: string | null;
  public_metadata: { role?: string };
}

// ─────────────────────────────────────────────────────────────
// POST /clerk-webhook
// ─────────────────────────────────────────────────────────────
const clerkWebhook = httpAction(async (ctx, request) => {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return new Response("Webhook secret not configured", { status: 500 });
  }

  // Verify svix signature
  const svix_id        = request.headers.get("svix-id");
  const svix_timestamp = request.headers.get("svix-timestamp");
  const svix_signature = request.headers.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Missing svix headers", { status: 400 });
  }

  const body = await request.text();
  const wh = new Webhook(webhookSecret);

  let event: { type: string; data: ClerkUserData };
  try {
    event = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as typeof event;
  } catch {
    return new Response("Invalid webhook signature", { status: 400 });
  }

  const { type, data } = event;
  const primaryEmail =
    data.email_addresses.find((e) => e.email_address)?.email_address ?? "";
  const fullName =
    [data.first_name, data.last_name].filter(Boolean).join(" ") ||
    primaryEmail;

  // You can sync Clerk users into your own "admins" table, or just
  // log the event. The example below logs to auditLogs.
  if (type === "user.created" || type === "user.updated") {
    await ctx.runMutation(api.auditLogs.logWebhookEvent, {
      actor: fullName || primaryEmail,
      action: `Clerk ${type}: ${fullName} (${primaryEmail})`,
      role: data.public_metadata?.role ?? "none",
    });
  }

  return new Response(null, { status: 200 });
});

// ─────────────────────────────────────────────────────────────
// Router
// ─────────────────────────────────────────────────────────────
const http = httpRouter();
http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: clerkWebhook,
});

export default http;
