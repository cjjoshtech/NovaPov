import { NextResponse } from "next/server";
import { createAnonClient } from "@/shim/client";
import { Db } from "@/shim/db";
import { runScheduledJobs } from "@/shim/rpc";

/** Every-minute jobs (scheduled publishing, ending ads, expiring Breaking). Called by an Appwrite scheduled function. */
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = process.env.NP_CRON_SECRET;
  if (!secret || req.headers.get("x-cron-secret") !== secret) return new NextResponse("Forbidden", { status: 403 });
  void createAnonClient;
  const db = new Db(async () => ({ uid: null, role: null, isAi: false }));
  const r = await runScheduledJobs(db);
  return NextResponse.json({ ok: true, ...r });
}
