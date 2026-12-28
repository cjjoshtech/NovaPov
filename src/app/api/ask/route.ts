import { NextResponse } from "next/server";

/** Ask NovaPov (AI) is switched off for now. */
export function POST() {
  return NextResponse.json({ error: "Not available." }, { status: 404 });
}
