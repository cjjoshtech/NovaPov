import { NextResponse } from "next/server";
import { z } from "zod";
import { loadReactionState } from "@/lib/reactions/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const id = z.string().uuid().safeParse(new URL(request.url).searchParams.get("article"));
  if (!id.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  try {
    return NextResponse.json(await loadReactionState(id.data), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
