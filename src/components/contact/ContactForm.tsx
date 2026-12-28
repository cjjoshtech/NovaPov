"use client";

import { useActionState } from "react";
import { sendContact } from "@/lib/contact/actions";
import { FormMessage } from "@/components/auth/FormMessage";
import { SubmitButton } from "@/components/auth/SubmitButton";

const field = "mt-1 w-full rounded-2xl border border-line bg-bg px-5 py-3 text-base text-fg";

export function ContactForm() {
  const [state, action] = useActionState(sendContact, undefined);
  const v = state?.status === "error" ? state.values : undefined;
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];

  return (
    <form action={action} key={state?.status === "success" ? "sent" : "form"} className="mt-4 space-y-4">
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="block text-sm font-medium text-fg">Your name
        <input name="name" required maxLength={100} defaultValue={v?.name ?? ""} autoComplete="name" className={field} />
        {err("name") ? <span className="mt-1 block text-sm font-normal text-red-300">{err("name")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">Email
        <input name="email" type="email" required maxLength={200} defaultValue={v?.email ?? ""} autoComplete="email" className={field} />
        {err("email") ? <span className="mt-1 block text-sm font-normal text-red-300">{err("email")}</span> : null}
      </label>
      <label className="block text-sm font-medium text-fg">Subject
        <input name="subject" maxLength={200} defaultValue={v?.subject ?? ""} className={field} />
      </label>
      <label className="block text-sm font-medium text-fg">Message
        <textarea name="message" required rows={6} maxLength={5000} defaultValue={v?.message ?? ""} className={field} />
        {err("message") ? <span className="mt-1 block text-sm font-normal text-red-300">{err("message")}</span> : null}
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending…">Send message</SubmitButton>
    </form>
  );
}
