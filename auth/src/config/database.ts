import { Prisma, PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger";

// ============================================
// PRISMA CLIENT SINGLETON
// ============================================
declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

const prismaClientOptions = {
  log:
    process.env.NODE_ENV === "development"
      ? [
          { level: "query" as const, emit: "event" as const },
          { level: "error" as const, emit: "stdout" as const },
          { level: "warn" as const, emit: "stdout" as const },
        ]
      : [{ level: "error" as const, emit: "stdout" as const }],
};

export const prisma = global.prisma || new PrismaClient(prismaClientOptions);

if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}

// ============================================
// QUERY LOGGING (Development)
// ============================================
if (process.env.NODE_ENV === "development") {
  prisma.$on("query" as never, (e: { query: string; duration: number }) => {
    logger.debug("Prisma Query", {
      query: e.query,
      duration: `${e.duration}ms`,
    });
  });
}

// ============================================
// DATABASE CONNECTION
// ============================================
export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info("Database connected successfully");
  } catch (error) {
    logger.error("Failed to connect to database", { error });
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
    logger.info("Database disconnected successfully");
  } catch (error) {
    logger.error("Failed to disconnect from database", { error });
    throw error;
  }
}

// ============================================
// TRANSACTION HELPER
// ============================================
export type TransactionClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use"
>;

export async function withTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(fn);
}

export default prisma;
