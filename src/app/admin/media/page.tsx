import type { Metadata } from "next";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, btnCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { MediaUploader } from "@/components/admin/MediaUploader";
import { updateMedia, reviewMedia } from "@/lib/newsroom/actions";

export const metadata: Metadata = { title: "Media library" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function MediaAdmin({ searchParams }: Props) {
  await requireStaff();
  const q = await searchParams;
  const db = await createClient();
  const { data } = await db.from("media_assets").select("id,public_url,mime_type,caption,alt_text,attribution,license,origin,review_status").order("created_at", { ascending: false }).limit(60);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Media library</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Every image needs alt text before it can be approved. AI-generated images must carry an attribution label and be reviewed by a person.</p>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />
      <div className="mt-6"><MediaUploader /></div>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {(data ?? []).map((m) => (
          <li key={m.id} className={cardCls}>
            {m.public_url && m.mime_type.startsWith("image/") ? <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-line"><Image src={m.public_url} alt={m.alt_text ?? ""} fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" /></div> : null}
            <p className="mt-3 text-xs text-fg-2">{m.origin} · <strong className="text-fg">{m.review_status}</strong></p>
            <form action={updateMedia} className="mt-2 grid gap-2">
              <input type="hidden" name="id" value={m.id} />
              <label className="grid gap-1 text-sm text-fg">Alt text<input name="alt_text" defaultValue={m.alt_text ?? ""} className={inputCls} /></label>
              <label className="grid gap-1 text-sm text-fg">Caption<input name="caption" defaultValue={m.caption ?? ""} className={inputCls} /></label>
              <label className="grid gap-1 text-sm text-fg">Attribution<input name="attribution" defaultValue={m.attribution ?? ""} className={inputCls} /></label>
              <label className="grid gap-1 text-sm text-fg">Licence<input name="license" defaultValue={m.license ?? ""} className={inputCls} /></label>
              <div><button className={primaryBtn}>Save details</button></div>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              {["approved","rejected","pending"].map((st) => <form key={st} action={reviewMedia}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="status" value={st} /><button className={btnCls}>{st === "approved" ? "Approve" : st === "rejected" ? "Reject" : "Back to pending"}</button></form>)}
            </div>
            {m.public_url ? <p className="mt-2 break-all text-xs text-fg-2">URL: {m.public_url}</p> : null}
          </li>
        ))}
      </ul>
    </>
  );
}
