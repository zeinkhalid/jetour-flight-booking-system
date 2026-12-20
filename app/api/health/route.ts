import { NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb";

/**
 * Production readiness & liveness check. Verifies MongoDB connectivity and reports latency.
 * Never leaks secrets, connection strings, or stack traces.
 */
export async function GET() {
  const started = Date.now();
  try {
    const mongoose = await connectDB();
    await mongoose.connection.db?.admin().ping();
    return NextResponse.json(
      {
        status: "ok",
        service: "jetour",
        uptimeSec: Math.floor(process.uptime()),
        db: { connected: true, latencyMs: Date.now() - started },
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        service: "jetour",
        uptimeSec: Math.floor(process.uptime()),
        db: { connected: false, latencyMs: Date.now() - started },
        timestamp: new Date().toISOString(),
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
