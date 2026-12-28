import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPublishedArticles } from "@/lib/news/queries";
import { SITE_URL } from "@/lib/site";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/newsletter/mailer";
import { firstParam } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Newsletter" };
export const dynamic = "force-dynamic";

async function sendManual(formData: FormData) {
  "use server";
  await requireAdmin();
  const parsed = z.object({ subject: z.string().trim().min(1).max(200), body: z.string().trim().min(1).max(5000) }).safeParse({
    subject: formData.get("subject"),
    body: formData.get("body"),
  });
  if (!parsed.success) redirect("/admin/newsletter?error=invalid");
  const supabase = await createClient();
  const { data: subs } = await supabase.from("newsletter_subscribers").select("email, unsubscribe_token").eq("status", "active").limit(5000);
  const base = SITE_URL ?? "";
  let sent = 0;
  for (const sub of (subs ?? []) as { email: string; unsubscribe_token: string | null }[]) {
    const unsub = sub.unsubscribe_token ? `${base}/api/newsletter/unsubscribe?token=${sub.unsubscribe_token}` : base;
    const res = await sendEmail(sub.email, parsed.data.subject, emailLayout({ headline: escapeHtml(parsed.data.subject), bodyHtml: escapeHtml(parsed.data.body).replace(/\n/g, "<br>"), unsubscribeUrl: unsub }));
    if (res.ok) sent += 1;
  }
  revalidatePath("/admin/newsletter");
  redirect(`/admin/newsletter?notice=sent-${sent}`);
}

async function sendTest(formData: FormData) {
  "use server";
  await requireAdmin();
  const parsed = z.object({ to: z.string().trim().email().max(200) }).safeParse({ to: formData.get("to") });
  if (!parsed.success) redirect("/admin/newsletter?error=invalid");
  const base = SITE_URL ?? "";
  const res = await sendEmail(parsed.data.to, "NovaPov test email", emailLayout({ headline: "It works", bodyHtml: "This is a test email from NovaPov. Nobody else received it.", buttonUrl: "https://www.novapov.com", buttonLabel: "Open NovaPov", unsubscribeUrl: base || "https://www.novapov.com" }));
  redirect(`/admin/newsletter?notice=${res.ok ? "test-ok" : `test-fail-${encodeURIComponent(res.reason)}`}`);
}

export default async function NewsletterAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createClient();
  const [pending, active, unsub, digest] = await Promise.all([
    supabase.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "unsubscribed"),
    getPublishedArticles({ page: 1 }),
  ]);
  const { data: subRows } = await supabase.from("newsletter_subscribers").select("email, status, created_at").order("created_at", { ascending: false }).limit(300);
  const notice = firstParam(params.notice);
  return (
    <>
      <h1 className="text-3xl font-semibold text-fg">Newsletter</h1>
      <p className="mt-3 text-fg-2">Double opt-in is on. Every email carries an unsubscribe link. Digest and breaking sends need the email provider connected.</p>
      {notice?.startsWith("sent-") ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Sent to {notice.replace("sent-", "")} subscribers.</p> : null}
      <dl className="mt-8 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-line bg-card p-4"><dt className="text-sm text-fg-2">Pending</dt><dd className="mt-1 text-3xl font-semibold text-fg">{pending.count ?? 0}</dd></div>
        <div className="rounded-2xl border border-line bg-card p-4"><dt className="text-sm text-fg-2">Active</dt><dd className="mt-1 text-3xl font-semibold text-fg">{active.count ?? 0}</dd></div>
        <div className="rounded-2xl border border-line bg-card p-4"><dt className="text-xs text-fg-2 sm:text-sm">Unsubscribed</dt><dd className="mt-1 text-3xl font-semibold text-fg">{unsub.count ?? 0}</dd></div>
      </dl>
      {notice === "test-ok" ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Test email sent. Check the inbox (and spam).</p> : null}
      {notice?.startsWith("test-fail-") ? <p role="alert" className="mt-5 rounded-xl border border-line px-4 py-3 text-sm text-fg">Test failed: {decodeURIComponent(notice.replace("test-fail-", ""))}</p> : null}
      <section className="mt-10 rounded-2xl border border-line bg-card p-5">
        <details>
        <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-semibold text-fg"><span>Who is on the list ({(subRows ?? []).length})</span><span className="text-sm font-normal text-fg-2">Tap to open ▾</span></summary>
        <ul className="mt-3 divide-y divide-line text-sm">
          {(subRows ?? []).map((s) => (
            <li key={`${s.email}${s.created_at}`} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 break-all text-fg">{s.email}</span>
              <span className="shrink-0 text-xs text-fg-2">{s.status} · {new Date(s.created_at as string).toLocaleDateString()}</span>
            </li>
          ))}
          {(subRows ?? []).length === 0 ? <li className="py-2 text-fg-2">Nobody has joined yet.</li> : null}
        </ul>
        </details>
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-fg">Send a test to one email</h2>
        <p className="mt-1 text-sm text-fg-2">Sends only to the address you type. Use this before sending to everyone.</p>
        <form action={sendTest} className="mt-4 flex flex-wrap gap-3">
          <input name="to" type="email" required placeholder="you@gmail.com" className="min-h-12 min-w-0 flex-1 rounded-full border border-line bg-bg px-5 text-base" />
          <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2">Send test</button>
        </form>
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-fg">Send manually</h2>
        <form action={sendManual} className="mt-4 grid gap-4">
          <label className="grid gap-2 text-sm font-medium text-fg">Subject<input name="subject" required maxLength={200} className="min-h-12 rounded-full border border-line bg-bg px-5 text-base font-normal" /></label>
          <label className="grid gap-2 text-sm font-medium text-fg">Message<textarea name="body" required rows={5} maxLength={5000} className="rounded-2xl border border-line bg-bg px-5 py-3 text-base font-normal" /></label>
          <button type="submit" className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2">Send to {active.count ?? 0} subscribers</button>
        </form>
      </section>
      <section className="mt-6 rounded-2xl border border-line bg-bg-2 p-5 text-sm leading-6 text-fg-2">
        <h2 className="font-semibold text-fg">Automatic sends</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Daily digest: scheduler calls <code>GET /api/newsletter/digest?secret=NEWSLETTER_CRON_SECRET</code> with the top {Math.min(5, digest.total)} stories.</li>
          <li>Breaking news: publishing a story flagged Breaking triggers an instant email + push automatically (best effort).</li>
        </ul>
      </section>
    </>
  );
}
