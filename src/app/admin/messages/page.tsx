import type { Metadata } from "next";
import { deleteMessage, markMessageRead } from "@/lib/contact/actions";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/news/format";

export const metadata: Metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

type Row = { id: string; name: string; email: string; subject: string; message: string; is_read: boolean; created_at: string };

export default async function MessagesAdmin() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("contact_messages").select("id, name, email, subject, message, is_read, created_at").order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []) as Row[];
  const unread = rows.filter((r) => !r.is_read).length;

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Messages</h1>
      <p className="mt-3 text-fg-2">Sent through the Contact page. {unread} unread.</p>
      {rows.length === 0 ? <p className="mt-8 text-fg-2">No messages yet.</p> : (
        <ul className="mt-8 space-y-4">
          {rows.map((m) => (
            <li key={m.id} className={`rounded-2xl border p-4 md:p-5 ${m.is_read ? "border-line bg-card" : "border-accent/50 bg-card"}`}>
              <p className="text-sm text-fg-2">
                <span className="font-medium text-fg">{m.name}</span> ·{" "}
                <a href={`mailto:${m.email}`} className="break-all text-accent-bright underline underline-offset-4">{m.email}</a> · {timeAgo(m.created_at)}
                {m.is_read ? null : <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-white">New</span>}
              </p>
              {m.subject ? <p className="mt-2 font-medium text-fg">{m.subject}</p> : null}
              <p className="mt-2 whitespace-pre-line break-words leading-7 text-fg-2">{m.message}</p>
              <div className="mt-4 flex gap-2">
                <form action={markMessageRead}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="read" value={m.is_read ? "0" : "1"} />
                  <button type="submit" className="min-h-10 rounded-full border border-line px-4 text-sm text-fg">{m.is_read ? "Mark unread" : "Mark read"}</button>
                </form>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <button type="submit" className="min-h-10 rounded-full border border-red-400/40 px-4 text-sm text-red-300">Delete</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
