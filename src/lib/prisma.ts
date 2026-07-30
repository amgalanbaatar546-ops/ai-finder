import "server-only";

import { PrismaClient } from "@prisma/client";

import { isDevelopment, isProduction } from "@/lib/env";
import { logger } from "@/lib/logger";

/**
 * Prisma client singleton.
 *
 * Next.js hot-reloads modules on every save in development. Without this
 * global cache each reload would open a fresh connection pool, and Neon would
 * start rejecting connections within a minute of active development.
 *
 * Connection strategy
 * -------------------
 * `DATABASE_URL` points at Neon's PgBouncer endpoint. Serverless functions
 * scale horizontally without bound, so a pooler is not optional — direct
 * connections would exhaust Postgres' `max_connections` under any real load.
 * Migrations use `DATABASE_URL_UNPOOLED` (see `datasource.directUrl` in the
 * schema) because DDL needs session-level state that PgBouncer cannot provide
 * in transaction pooling mode.
 */

const createPrismaClient = () =>
  new PrismaClient({
    log: isDevelopment
      ? [
          { emit: "event", level: "query" },
          { emit: "stdout", level: "warn" },
          { emit: "stdout", level: "error" },
        ]
      : [
          { emit: "event", level: "warn" },
          { emit: "event", level: "error" },
        ],
    errorFormat: isProduction ? "minimal" : "pretty",
  });

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!globalForPrisma.prisma) {
  if (isDevelopment) {
    // Surfaces N+1 queries while they are still cheap to fix.
    prisma.$on("query", (event) => {
      logger.debug("prisma.query", { durationMs: event.duration, query: event.query });
    });
  } else {
    prisma.$on("warn", (event) =>
      logger.warn("prisma.warn", { target: event.target, message: event.message }),
    );
    prisma.$on("error", (event) =>
      logger.error("prisma.error", { target: event.target, message: event.message }),
    );
  }
}

if (!isProduction) {
  globalForPrisma.prisma = prisma;
}

export type { Prisma } from "@prisma/client";
