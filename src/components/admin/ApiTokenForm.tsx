"use client";

import { useActionState } from "react";
import { createApiToken } from "@/lib/api/actions";
import type { TokenState } from "@/lib/api/state";
import { SCOPES } from "@/lib/api/scopes";

const field = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-fg";

export function ApiTokenForm() {
  const [state, action, pending] = useActionState<TokenState, FormData>(createApiToken, { status: "idle" });
  return (
    <form action={action} className="grid gap-3 rounded-2xl border border-line bg-card p-4">
      <h2 className="text-lg font-semibold text-fg">Create a token</h2>
      <label className="text-sm font-medium text-fg">Name<input name="name" required maxLength={60} defaultValue="Muse" className={field} /></label>
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium text-fg">Permissions</legend>
        {SCOPES.map((s) => (
          <label key={s.id} className="flex items-start gap-2 text-sm text-fg"><input type="checkbox" name="scopes" value={s.id} defaultChecked={s.on} className="mt-1" />{s.label}</label>
        ))}
      </fieldset>
      <label className="text-sm font-medium text-fg">Expires after (days, optional)<input name="days" type="number" min={1} max={365} inputMode="numeric" className={field} /></label>
      <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center justify-center justify-self-start rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-5 text-sm font-medium text-white disabled:opacity-50">{pending ? "Creating…" : "Create token"}</button>
      {state.status === "error" ? <p role="alert" className="text-sm text-red-300">{state.message}</p> : null}
      {state.status === "ok" && state.token ? (
        <div role="status" className="grid gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3">
          <p className="text-sm text-fg">{state.message}</p>
          <code className="break-all rounded-lg bg-bg p-2 text-xs text-fg select-all">{state.token}</code>
        </div>
      ) : null}
    </form>
  );
}
