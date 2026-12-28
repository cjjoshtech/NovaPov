"use client";

import { useActionState } from "react";
import { submitCreatorApplication } from "@/lib/creators/apply-actions";
import { FormMessage } from "@/components/auth/FormMessage";
import { SubmitButton } from "@/components/auth/SubmitButton";

const field = "mt-1 w-full rounded-2xl border border-line bg-bg px-5 py-3 text-base text-fg";
const errCls = "mt-1 block text-sm font-normal text-red-300";

export function CreatorApplyForm({ defaultName }: { defaultName: string }) {
  const [state, action] = useActionState(submitCreatorApplication, undefined);
  const v = state?.status === "error" ? state.values : undefined;
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];

  if (state?.status === "success") {
    return (
      <div role="status" className="mt-6 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-5 text-fg">
        <p className="leading-7">{state.message}</p>
      </div>
    );
  }
  return (
    <form action={action} className="mt-6 space-y-4">
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="block text-sm font-medium text-fg">Your name
        <input name="full_name" required maxLength={100} defaultValue={v?.full_name ?? defaultName} className={field} />
        {err("full_name") ? <span className={errCls}>{err("full_name")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">Short bio (shown on your creator page)
        <textarea name="bio" required rows={3} maxLength={400} defaultValue={v?.bio ?? ""} className={field} />
        {err("bio") ? <span className={errCls}>{err("bio")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">What will you write about?
        <input name="topics" maxLength={300} defaultValue={v?.topics ?? ""} placeholder="e.g. Technology, Gaming" className={field} />
      </label>
      <label className="block text-sm font-medium text-fg">Links to your writing (optional)
        <textarea name="samples" rows={3} maxLength={2000} defaultValue={v?.samples ?? ""} className={field} />
        <span className="mt-1 block text-xs font-normal text-fg-2">One link per line.</span>
      </label>
      <label className="block text-sm font-medium text-fg">Why do you want to write for NovaPov?
        <textarea name="why" required rows={4} maxLength={3000} defaultValue={v?.why ?? ""} className={field} />
        {err("why") ? <span className={errCls}>{err("why")}</span> : null}
      </label>
      <label className="flex gap-3 rounded-2xl border border-line p-4 text-sm leading-6 text-fg-2">
        <input type="checkbox" name="terms" className="mt-1 h-5 w-5 shrink-0" />
        I understand that every story I write is reviewed by the NovaPov team before it is published, that being approved does not guarantee payment, and that I will only submit work that is my own and accurate.
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending…">Send application</SubmitButton>
    </form>
  );
}
