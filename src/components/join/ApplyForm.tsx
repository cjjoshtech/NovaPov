"use client";

import { useActionState, useEffect, useState } from "react";
import { submitApplication } from "@/lib/join/actions";
import { JOIN_CATEGORIES } from "@/lib/join/roles";
import { FormMessage } from "@/components/auth/FormMessage";
import { SubmitButton } from "@/components/auth/SubmitButton";

const field = "mt-1 w-full rounded-2xl border border-line bg-bg px-5 py-3 text-base text-fg";
const errCls = "mt-1 block text-sm font-normal text-red-300";

export function ApplyForm({ initialCategory, initialRole }: { initialCategory: string; initialRole: string }) {
  const [state, action] = useActionState(submitApplication, undefined);
  const v = state?.status === "error" ? state.values : undefined;
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];
  const [cat, setCat] = useState<string>(v?.category ?? initialCategory);
  const [method, setMethod] = useState<string>("email");
  const roles = JOIN_CATEGORIES.find((c) => c.id === cat)?.roles ?? [];

  useEffect(() => { if (state?.status === "success") { try { localStorage.setItem("novapov-applied", "1"); } catch {} } }, [state]);

  if (state?.status === "success") {
    return (
      <div role="status" className="mt-6 rounded-2xl border border-success/30 bg-success/10 p-5 text-fg">
        <p className="leading-7">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-4">
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="block text-sm font-medium text-fg">Full name
        <input name="full_name" required maxLength={100} defaultValue={v?.full_name ?? ""} autoComplete="name" className={field} />
        {err("full_name") ? <span className={errCls}>{err("full_name")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">Email
        <input name="email" type="email" required maxLength={200} defaultValue={v?.email ?? ""} autoComplete="email" className={field} />
        {err("email") ? <span className={errCls}>{err("email")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">Country or location
        <input name="country" required maxLength={100} defaultValue={v?.country ?? ""} autoComplete="country-name" className={field} />
        {err("country") ? <span className={errCls}>{err("country")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">Category
        <select name="category" value={cat} onChange={(e) => setCat(e.target.value)} className={field}>
          {JOIN_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium text-fg">Role
        <select name="role" key={cat} defaultValue={cat === initialCategory && roles.includes(initialRole as never) ? initialRole : (v?.role ?? roles[0])} className={field}>
          {roles.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        {err("role") ? <span className={errCls}>{err("role")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">Your skills and experience
        <textarea name="skills" required rows={5} maxLength={3000} defaultValue={v?.skills ?? ""} className={field} />
        <span className="mt-1 block text-xs font-normal text-fg-2">No CV needed. A short description is enough.</span>
        {err("skills") ? <span className={errCls}>{err("skills")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">Links to your work (optional)
        <textarea name="links" rows={3} maxLength={2000} defaultValue={v?.links ?? ""} className={field} />
        <span className="mt-1 block text-xs font-normal text-fg-2">Portfolio, writing samples, channel or profile links, one per line.</span>
      </label>
      <label className="block text-sm font-medium text-fg">Availability (optional)
        <input name="availability" maxLength={500} defaultValue={v?.availability ?? ""} placeholder="e.g. weekday evenings, about 5 hours a week" className={field} />
      </label>
      <label className="block text-sm font-medium text-fg">Why do you want to join?
        <textarea name="motivation" required rows={4} maxLength={3000} defaultValue={v?.motivation ?? ""} className={field} />
        {err("motivation") ? <span className={errCls}>{err("motivation")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">How should we contact you?
        <select name="contact_method" value={method} onChange={(e) => setMethod(e.target.value)} className={field}>
          <option value="email">Email</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
      </label>
      {method === "whatsapp" ? (
        <label className="block text-sm font-medium text-fg">WhatsApp number
          <input name="contact_detail" maxLength={100} defaultValue={v?.contact_detail ?? ""} autoComplete="tel" className={field} />
          {err("contact_detail") ? <span className={errCls}>{err("contact_detail")}</span> : null}
        </label>
      ) : null}

      <fieldset className="space-y-3 rounded-2xl border border-line p-4 text-sm leading-6 text-fg-2">
        <label className="flex gap-3"><input type="checkbox" name="age" className="mt-1 h-5 w-5 shrink-0" /> I confirm that I am 18 years old or older.</label>
        <label className="flex gap-3"><input type="checkbox" name="terms" className="mt-1 h-5 w-5 shrink-0" /> I understand that NovaPov is an early-stage project with no guaranteed salary budget, and that applying does not guarantee selection, pay, equity, ownership or any other benefit.</label>
        <label className="flex gap-3"><input type="checkbox" name="privacy" className="mt-1 h-5 w-5 shrink-0" /> I agree that NovaPov may store and review the information above to consider my application. It is deleted after about 6 months if I am not selected.</label>
      </fieldset>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending…">Send application</SubmitButton>
    </form>
  );
}
