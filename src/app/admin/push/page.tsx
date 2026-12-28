import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { sendPushToAll } from "@/lib/push/send";
import { getVapidKeys } from "@/lib/push/vapid";
import { firstParam } from "@/lib/auth/redirect";
import { timeAgo } from "@/lib/news/format";

export const metadata: Metadata = { title: "Alerts" };
export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-2xl border border-line bg-bg px-5 py-3 text-base text-fg";

async function dropAlert(formData: FormData) {
  "use server";
  await requireAdmin();
  const parsed = z
    .object({
      message: z.string().trim().min(1).max(200),
      link: z.string().trim().max(500).optional(),
    })
    .safeParse({ message: formData.get("message"), link: (formData.get("link") as string | null) || undefined });
  if (!parsed.success) redirect("/admin/push?error=bad-alert");
  const link = parsed.data.link;
  if (link && !(link.startsWith("/") && !link.startsWith("//")) && !/^https?:\/\//i.test(link)) redirect("/admin/push?error=bad-link");
  const supabase = await createClient();
  const { error } = await supabase.from("bell_alerts").insert({ message: parsed.data.message, link: link ?? null });
  if (error) redirect("/admin/push?error=bad-alert");
  revalidatePath("/api/notifications");
  redirect("/admin/push?notice=dropped");
}

async function removeAlert(formData: FormData) {
  "use server";
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("bell_alerts").delete().eq("id", id.data);
  revalidatePath("/admin/push");
  revalidatePath("/api/notifications");
}

async function sendManual() {
  "use server";
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("push_subscriptions").select("id, endpoint").limit(5000);
  const result = await sendPushToAll((data ?? []) as { id: string; endpoint: string }[]);
  if (!result.configured) redirect("/admin/push?error=not-configured");
  if (result.removed > 0 && "dead" in result) {
    await supabase.from("push_subscriptions").delete().in("id", (result.dead as string[]).slice(0, 500));
  }
  revalidatePath("/admin/push");
  redirect(`/admin/push?notice=sent-${result.sent}`);
}

export default async function PushAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createClient();
  const { count } = await supabase.from("push_subscriptions").select("id", { count: "exact", head: true });
  const { data: live } = await supabase.from("bell_alerts").select("id, message, link, created_at").order("created_at", { ascending: false }).limit(50);
  const alerts = (live ?? []) as { id: string; message: string; link: string | null; created_at: string }[];
  const configured = !!getVapidKeys();
  const notice = firstParam(params.notice);
  const error = firstParam(params.error);
  return (
    <>
      <h1 className="text-3xl font-semibold text-fg">Alerts</h1>
      <dl className="mt-6 grid grid-cols-3 gap-3">
        {[
          ["Phones subscribed", String(count ?? 0), "can get push"],
          ["On the bell now", String(alerts.length), "last 24 hours"],
          ["Phone push", configured ? "On" : "Off", configured ? "ready to send" : "needs VAPID keys"],
        ].map(([label, value, note]) => (
          <div key={label} className="rounded-2xl border border-line bg-gradient-to-br from-cyan-400/10 to-indigo-500/10 p-4">
            <dt className="text-xs uppercase tracking-wide text-fg-2">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums text-fg">{value}</dd>
            <p className="mt-1 text-xs text-fg-2">{note}</p>
          </div>
        ))}
      </dl>
      {notice === "dropped" ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Alert dropped. It now shows on the bell for 24 hours.</p> : null}
      {notice?.startsWith("sent-") ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Alert sent to {notice.replace("sent-", "")} devices.</p> : null}
      {error === "bad-alert" ? <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-fg">Write a message of up to 200 characters.</p> : null}
      {error === "bad-link" ? <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-fg">The link must start with / (a page on this site) or https://.</p> : null}
      {error === "not-configured" ? <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-fg">Push is not configured yet.</p> : null}

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-fg">Bell alert</h2>
        <p className="mt-2 text-fg-2">Write a message and drop it. It shows on the bell icon for every visitor and disappears after 24 hours. To put a story on the bell, tick the bell box when you write the story.</p>
        <form action={dropAlert} className="mt-4 space-y-4 rounded-3xl border border-cyan-400/25 bg-card p-5 shadow-[0_0_44px_-20px_rgba(0,217,255,.6)]">
          <label className="block text-sm font-medium text-fg">Alert message
            <textarea name="message" required rows={3} maxLength={200} className={input} placeholder="Example: Live blog starts at 6 PM" />
          </label>
          <label className="block text-sm font-medium text-fg">Link (optional)
            <input name="link" maxLength={500} className={input} placeholder="/news/your-story or https://" />
          </label>
          <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2">Drop alert</button>
        </form>

        <h3 className="mt-8 text-lg font-semibold text-fg">On the bell now</h3>
        {alerts.length === 0 ? <p className="mt-2 text-sm text-fg-2">No alerts in the last 24 hours.</p> : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
            {alerts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="break-words text-fg">{a.message}</p>
                  <p className="text-xs text-fg-2">{timeAgo(a.created_at)}{a.link ? ` · ${a.link}` : ""}</p>
                </div>
                <form action={removeAlert}>
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit" className="min-h-10 rounded-full border border-red-400/40 px-4 text-sm text-red-300">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 border-t border-line pt-8">
        <h2 className="text-xl font-semibold text-fg">Phone push alert</h2>
        <p className="mt-2 text-fg-2">
          {configured
            ? `${count ?? 0} devices subscribed. A push is sent only when you press the button below. It shows the latest published story.`
            : "Phone push is not switched on yet. It needs the VAPID keys (see SETUP-SUPABASE.md)."}
        </p>
        <form action={sendManual} className="mt-4">
          <button type="submit" className="inline-flex min-h-12 items-center rounded-full border border-line px-6 font-medium text-fg hover:border-fg-2/50">
            Send alert about the latest story
          </button>
        </form>
      </section>
    </>
  );
}
