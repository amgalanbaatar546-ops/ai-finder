import { handlers } from "@/lib/auth";

/**
 * Auth.js catch-all endpoint: OAuth callbacks, magic-link verification,
 * sign-out and CSRF token issuance.
 *
 * The Node.js runtime is mandatory — the Prisma adapter reads and writes
 * sessions here, and Prisma does not run on the Edge.
 */
export const runtime = "nodejs";

export const { GET, POST } = handlers;
