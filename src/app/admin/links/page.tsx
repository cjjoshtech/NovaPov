import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { cleanConfig, DEFAULT_CONFIG } from "@/lib/links/config";
import { LinksEditor } from "@/components/admin/LinksEditor";

export const metadata: Metadata = { title: "Link page" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminLinks({ searchParams }: Props) {
  await requireAdmin();
  const q = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("link_page").select("config").eq("id", 1).maybeSingle();
  const config = data?.config ? cleanConfig(data.config) : DEFAULT_CONFIG;
  const error = firstParam(q.error);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Link page</h1>
      <p className="mt-3 max-w-2xl text-fg-2">
        One page that holds all your links, to share on X and other social accounts. Change anything on the left and watch the preview on the right. Tap Save and publish to put it live at <Link className="text-accent-bright underline underline-offset-4" href="/links" target="_blank">/links</Link>.
      </p>
      {q.saved ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Saved. The page is live.</p> : null}
      {error ? <p role="alert" className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-fg">{error}</p> : null}
      <LinksEditor initial={config} />
    </>
  );
}
