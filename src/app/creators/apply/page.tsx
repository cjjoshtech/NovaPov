import type { Metadata } from "next";
import Link from "next/link";
import { CreatorApplyForm } from "@/components/creators/CreatorApplyForm";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Become a creator", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CreatorApplyPage() {
  const user = await requireUser("/creators/apply");
  const supabase = await createClient();
  const [{ data: creator }, { data: app }, { data: prof }] = await Promise.all([
    supabase.from("creators").select("handle").eq("user_id", user.id).eq("is_active", true).maybeSingle(),
    supabase.from("creator_applications").select("status, admin_note, created_at").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);

  const box = "mt-6 rounded-2xl border border-line bg-card p-5 leading-7 text-fg";
  return (
    <div className="container-np py-12 md:py-16">
      <div className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent-bright">Creators</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Become a NovaPov creator</h1>
        <p className="mt-4 leading-7 text-fg-2">Write stories on technology, science, culture and gaming. Our team reviews every story before it goes live.</p>

        {creator ? (
          <div className={box}>
            <p>You are an approved creator.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/creator" className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-6 text-sm font-semibold text-white">Open creator panel</Link>
              <Link href={`/creators/${creator.handle}`} className="inline-flex min-h-11 items-center rounded-full border border-line px-6 text-sm text-fg">View my page</Link>
            </div>
          </div>
        ) : app ? (
          <div className={box}>
            <p className="text-sm uppercase tracking-wider text-fg-2">Your application</p>
            <p className="mt-1 text-2xl font-semibold">{app.status === "New" ? "Received" : app.status === "Later" ? "Kept for later" : app.status === "Rejected" ? "Not accepted this time" : app.status}</p>
            <p className="mt-2 text-fg-2">
              {app.status === "New" || app.status === "Later"
                ? "The team will look at it soon. Check back on this page."
                : app.status === "Rejected"
                  ? "Thank you for applying. You are welcome to keep reading and following creators."
                  : "Approved."}
            </p>
          </div>
        ) : (
          <CreatorApplyForm defaultName={(prof?.display_name as string | null) ?? ""} />
        )}
      </div>
    </div>
  );
}
