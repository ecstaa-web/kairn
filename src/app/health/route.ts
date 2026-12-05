import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { logger } from "@/server/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        database: "ok",
        version: process.env.npm_package_version ?? "0.1.0",
        latencyMs: Date.now() - started,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    logger.error(
      { err: error instanceof Error ? error.message : "unknown" },
      "health check failed",
    );
    return NextResponse.json(
      { status: "degraded", database: "error" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
