import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Tells the bottom tab bar where the Creator tab should lead: none (never applied), applied (waiting or decided) or creator (approved). */
export async function GET() {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return NextResponse.json({ state: "none" });
    const uid = user.id;
    const newAccount = Date.now() - new Date(user.created_at).getTime() < 3 * 24 * 3600 * 1000;
    const [{ data: c }, { data: a }, { data: pr }] = await Promise.all([
      supabase.from("creators").select("user_id").eq("user_id", user.id).eq("is_active", true).maybeSingle(),
      supabase.from("creator_applications").select("id").eq("user_id", user.id).maybeSingle(),
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    ]);
    const staff = Boolean(pr?.role && pr.role !== "user");
    return NextResponse.json({ state: c ? "creator" : a ? "applied" : "none", uid, newAccount, staff }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ state: "none" });
  }
}
