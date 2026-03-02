import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// ─── Config ───────────────────────────────────────────────────────────────────

export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"],
};

const HAS_CLERK =
  !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  !!process.env.CLERK_SECRET_KEY;

const PUBLIC_PATHS = ["/login", "/checkin"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p));
}

function isAdminValue(value: unknown): boolean {
  if (value === true || value === "true") return true;
  if (typeof value === "string") return value.toLowerCase() === "admin";
  return false;
}

function isAdmin(obj: Record<string, unknown> | undefined): boolean {
  if (!obj) return false;

  // Check top-level role fields
  const roleFields = ["role", "admin", "isAdmin"];
  if (roleFields.some((key) => isAdminValue(obj[key]))) return true;

  // Check nested metadata objects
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

function redirectToLogin(requestUrl: string, unauthorized = false): NextResponse {
  const url = new URL("/login", requestUrl);
  if (unauthorized) url.searchParams.set("unauthorized", "1");
  return NextResponse.redirect(url);
}

// ─── Middleware ───────────────────────────────────────────────────────────────

// When Clerk is not configured, allow all requests through
function noAuthMiddleware(): NextResponse {
  return NextResponse.next();
}

// When Clerk is configured, enforce authentication and authorization
const authMiddleware = clerkMiddleware(async (auth, request) => {
  const { pathname } = new URL(request.url);

  if (isPublicPath(pathname)) return NextResponse.next();

  const { userId, sessionClaims } = await auth();

  if (!userId) return redirectToLogin(request.url);

  // Fast path: admin role in session claims (no extra API call needed)
  if (isAdmin(sessionClaims as Record<string, unknown> | undefined)) {
    return NextResponse.next();
  }

  // Slow path: check user record via Clerk API
  try {
    const { clerkClient } = await import("@clerk/nextjs/server");
    const client = await clerkClient();
    const user = await client.users.getUser(userId);

    if (isAdmin(user.publicMetadata as Record<string, unknown> | undefined)) {
      return NextResponse.next();
    }

    const hasDvlaEmail = user.emailAddresses.some((e) =>
      e.emailAddress.toLowerCase().endsWith("@dvla.gov")
    );

    if (hasDvlaEmail) return NextResponse.next();
  } catch (err) {
    console.error("[middleware] Clerk API error:", err);
  }

  return redirectToLogin(request.url, true);
});

export default HAS_CLERK ? authMiddleware : noAuthMiddleware;
