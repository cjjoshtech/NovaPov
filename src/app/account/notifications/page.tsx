import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/news/queries";
import { FollowButton } from "@/components/member/FollowButton";
import { savePrefs } from "@/lib/member/actions";

export const metadata: Metadata = { title: "Alerts and email", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser("/account/notifications");
  const db = await createClient();
  const [{ data: prefs }, { data: fol }, cats] = await Promise.all([
    db.from("user_prefs").select("notify_breaking, notify_followed, email_brief").eq("user_id", user.id).maybeSingle(),
    db.from("topic_follows").select("category_id").eq("user_id", user.id),
    getCategories(),
  ]);
  const followed = new Set((fol ?? []).map((r) => r.category_id as string));
  const p = { notify_breaking: prefs?.notify_breaking ?? true, notify_followed: prefs?.notify_followed ?? true, email_brief: prefs?.email_brief ?? false };
  const row = "flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-card p-4";
  return (
    <section className="container-np max-w-2xl py-12 md:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Alerts and email</h1>
      <form action={savePrefs} className="mt-8 space-y-3">
        <label className={row}><input type="checkbox" name="notify_breaking" defaultChecked={p.notify_breaking} className="mt-1 h-5 w-5 accent-purple-600" /><span><span className="block font-medium text-fg">Breaking news alerts</span><span className="block text-sm text-fg-2">Alerts for major breaking stories.</span></span></label>
        <label className={row}><input type="checkbox" name="notify_followed" defaultChecked={p.notify_followed} className="mt-1 h-5 w-5 accent-purple-600" /><span><span className="block font-medium text-fg">Alerts for topics I follow</span><span className="block text-sm text-fg-2">New stories in the topics you follow below.</span></span></label>
        <label className={row}><input type="checkbox" name="email_brief" defaultChecked={p.email_brief} className="mt-1 h-5 w-5 accent-purple-600" /><span><span className="block font-medium text-fg">Email me my daily brief</span><span className="block text-sm text-fg-2">Sent to {user.email}.</span></span></label>
        <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2">Save choices</button>
      </form>
      <p className="mt-4 text-sm text-fg-2">Your choices are saved now. Email briefings start once NovaPov&apos;s email address is set up, and targeted alerts are being rolled out. We&apos;ll use your choices when they go live.</p>

      <h2 className="mt-12 text-xl font-semibold text-fg">Topics you follow</h2>
      <ul className="mt-5 space-y-3">
        {cats.filter((c) => !c.parent_id).map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3 pl-5">
            <Link href={`/topics/${c.slug}`} className="font-medium text-fg hover:underline">{c.name}</Link>
            <FollowButton categoryId={c.id} initial={followed.has(c.id)} signedIn next="/account/notifications" />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm"><Link href="/topics" className="text-fg-2 underline underline-offset-4 hover:text-fg">Browse all topics</Link></p>
    </section>
  );
}
