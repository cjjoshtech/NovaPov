import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { revokeApiToken, updateApiToken } from "@/lib/api/actions";
import { SCOPES } from "@/lib/api/scopes";
import { ApiTokenForm } from "@/components/admin/ApiTokenForm";

export const metadata: Metadata = { title: "API access" };

type Tok = { id: string; name: string; token_prefix: string; scopes: string[]; created_at: string; last_used_at: string | null; expires_at: string | null; revoked_at: string | null };
const field = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-fg";

export default async function ApiAccess() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_list_api_tokens");
  const tokens = (Array.isArray(data) ? data : []) as Tok[];
  const fmt = (s: string | null) => (s ? new Date(s).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "never");
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">API access</h1>
      <p className="mt-3 max-w-2xl text-fg-2">
        Lets an AI writer such as Muse, Claude or ChatGPT work with NovaPov through a token you can edit or switch off at any time. It can read stories, write hidden drafts with pictures, and send them to the Review Queue. It can never publish: a human approves every story. It cannot change the site itself, only its own drafts.
      </p>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <ApiTokenForm />
        <section className="rounded-2xl border border-line bg-card p-4 text-sm text-fg-2">
          <h2 className="text-lg font-semibold text-fg">How to connect</h2>
          <p className="mt-2">Send the token as a header on every request: <code className="text-fg">Authorization: Bearer &lt;token&gt;</code></p>
          <p className="mt-2">MCP address: <code className="break-all text-fg">https://www.novapov.com/api/mcp</code></p>
          <p className="mt-2">Plain API: <code className="break-all text-fg">https://www.novapov.com/api/v1</code></p>
          <p className="mt-2">For ChatGPT (custom GPT Actions) and other tools that read an API description: <code className="break-all text-fg">https://www.novapov.com/api/v1/openapi.json</code></p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li><code>GET /categories</code>, <code>GET /stories</code>, <code>GET /stories/&#123;id&#125;</code></li>
            <li><code>POST /uploads</code> sends a picture (max 3 MB) and returns its address</li>
            <li><code>POST /stories</code> makes a draft, <code>PATCH /stories/&#123;id&#125;</code> edits it</li>
            <li><code>POST /stories/&#123;id&#125;/submit</code> sends it to the Review Queue</li>
            <li><code>GET /analytics?days=7</code></li>
          </ul>
        </section>
      </div>
      <h2 className="mt-8 text-lg font-semibold text-fg">Your tokens</h2>
      <ul className="mt-3 grid gap-3">
        {tokens.map((t) => (
          <li key={t.id} className="rounded-2xl border border-line bg-card p-4 text-sm">
            <p className="font-medium text-fg">{t.name} <span className="font-normal text-fg-2">({t.token_prefix}…)</span> {t.revoked_at ? <span className="ml-2 rounded-full border border-red-400/40 px-2 py-0.5 text-xs text-red-300">switched off</span> : null}</p>
            <p className="mt-1 text-fg-2">Can: {t.scopes.join(", ")}</p>
            <p className="text-fg-2">Created {fmt(t.created_at)} · last used {fmt(t.last_used_at)}{t.expires_at ? ` · expires ${fmt(t.expires_at)}` : ""}</p>
            {!t.revoked_at ? (
              <div className="mt-3 grid gap-2">
                <details className="rounded-xl border border-line p-3">
                  <summary className="cursor-pointer text-sm font-medium text-fg">Edit name, permissions and expiry</summary>
                  <form action={updateApiToken} className="mt-3 grid gap-3">
                    <input type="hidden" name="id" value={t.id} />
                    <label className="text-sm font-medium text-fg">Name<input name="name" required maxLength={60} defaultValue={t.name} className={field} /></label>
                    <fieldset className="grid gap-2">
                      <legend className="text-sm font-medium text-fg">Permissions</legend>
                      {SCOPES.map((s) => (
                        <label key={s.id} className="flex items-start gap-2 text-sm text-fg"><input type="checkbox" name="scopes" value={s.id} defaultChecked={t.scopes.includes(s.id)} className="mt-1" />{s.label}</label>
                      ))}
                    </fieldset>
                    <label className="text-sm font-medium text-fg">Expires after (days from today, blank = never)<input name="days" type="number" min={1} max={365} inputMode="numeric" className={field} /></label>
                    <button type="submit" className="inline-flex min-h-10 items-center justify-center justify-self-start rounded-full border border-line px-4 text-sm font-medium text-fg">Save changes</button>
                  </form>
                </details>
                <form action={revokeApiToken}>
                  <input type="hidden" name="id" value={t.id} />
                  <button type="submit" className="inline-flex min-h-10 items-center rounded-full border border-red-400/40 px-4 text-sm text-red-300">Switch off now</button>
                </form>
              </div>
            ) : null}
          </li>
        ))}
        {tokens.length === 0 ? <li className="text-sm text-fg-2">No tokens yet.</li> : null}
      </ul>
    </>
  );
}
