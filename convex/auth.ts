import type { MutationCtx, QueryCtx } from "./_generated/server";

type Ctx = QueryCtx | MutationCtx;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isAdminValue(value: unknown): boolean {
  if (value === true || value === "true") return true;
  if (typeof value === "string") return value.toLowerCase() === "admin";
  return false;
}

function isAdminObject(obj: Record<string, unknown>): boolean {
  // Check direct role fields
  const roleFields = ["role", "isAdmin", "admin"];
  if (roleFields.some((key) => isAdminValue(obj[key]))) return true;

  // Check one level of nested metadata
  const metadataFields = [
    "public_metadata",
    "publicMetadata",
  ];

  for (const key of metadataFields) {
    const child = obj[key];
    if (child && typeof child === "object") {
      const role = (child as Record<string, unknown>)["role"];
      if (isAdminValue(role)) return true;
    }
  }

  return false;
}

function isAdminClaims(claims: unknown): boolean {
  if (!claims || typeof claims !== "object") return false;
  const obj = claims as Record<string, unknown>;

  // Check the claims object itself
  if (isAdminObject(obj)) return true;

  // Check any nested metadata objects
  const metadataFields = ["publicMetadata", "public_metadata"];
  for (const key of metadataFields) {
    const child = obj[key];
    if (child && typeof child === "object" && isAdminObject(child as Record<string, unknown>)) {
      return true;
    }
  }

  return false;
}

function getEmail(identity: Record<string, unknown>): string | undefined {
  const email = identity["email"] ?? identity["emailAddress"];
  return typeof email === "string" ? email.toLowerCase() : undefined;
}

export function getActorLabel(identity: Record<string, unknown>, forceAdmin?: boolean): string {
  if (forceAdmin) return "Admin";
  const name = typeof identity["name"] === "string" ? identity["name"].trim() : "";
  if (name) return name;
  const email = getEmail(identity);
  if (email) return email;
  const username = typeof identity["username"] === "string" ? identity["username"].trim() : "";
  if (username) return username;
  return "User";
}

// ─── Settings helpers ─────────────────────────────────────────────────────────

async function getSetting(ctx: Ctx, key: string): Promise<unknown> {
  const row = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  return row?.value;
}

// ─── Auth guards ──────────────────────────────────────────────────────────────

export async function requireIdentity(ctx: Ctx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated.");
  return identity;
}

export async function requireAdmin(ctx: Ctx) {
  const identity = await requireIdentity(ctx);
  const identityObj = identity as unknown as Record<string, unknown>;
  const claims = identity.claims as Record<string, unknown> | undefined;
  const email = getEmail(identityObj);

  // ── Load security settings ─────────────────────────────────────────────────
  let allowAny = false;
  let adminDomain: string | undefined;

  try {
    const allowAnySetting = await getSetting(ctx, "security_allow_any_authenticated");
    allowAny = allowAnySetting === true || allowAnySetting === "true";

    const domainSetting = await getSetting(ctx, "admin_email_domain");
    adminDomain = typeof domainSetting === "string" ? domainSetting : undefined;

    // First-run fallback: no settings exist yet → allow any authenticated user
    if (!allowAny && !adminDomain) {
      const anyRow = await ctx.db.query("settings").take(1);
      if (anyRow.length === 0) allowAny = true;
    }
  } catch {
    // Settings table may not exist yet — fail open so first-run works
  }

  // ── Authorization checks ───────────────────────────────────────────────────
  const hasDvlaEmail = !!email?.endsWith("@dvla.gov");
  const hasAdminDomainEmail = !!adminDomain && !!email?.endsWith(`@${adminDomain.toLowerCase()}`);

  const allowed =
    allowAny ||
    hasDvlaEmail ||
    hasAdminDomainEmail ||
    isAdminClaims(claims) ||
    isAdminClaims(identityObj);

  if (!allowed) throw new Error("Admin access required.");
  return identity;
}
