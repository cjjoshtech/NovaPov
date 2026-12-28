"use client";

import { useActionState } from "react";
import { signUp } from "@/lib/auth/actions";
import { FormField } from "@/components/auth/FormField";
import { FormMessage } from "@/components/auth/FormMessage";
import { SubmitButton } from "@/components/auth/SubmitButton";

export function RegisterForm() {
  const [state, action] = useActionState(signUp, undefined);

  if (state?.status === "success") return <FormMessage state={state} />;

  return (
    <form action={action} noValidate className="space-y-5">
      <FormField
        label="Name"
        name="displayName"
        autoComplete="name"
        required={false}
        maxLength={60}
        defaultValue={state?.values?.displayName}
        error={state?.fieldErrors?.displayName?.[0]}
      />
      <FormField
        label="Email address"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        defaultValue={state?.values?.email}
        error={state?.fieldErrors?.email?.[0]}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={state?.fieldErrors?.password?.[0]}
      />
      <FormMessage state={state} />
      <label className="flex items-start gap-3 text-sm leading-6 text-fg-2">
        <input type="checkbox" name="newsletter" value="on" className="mt-1 h-4 w-4 accent-accent" />
        <span>Email me when new NovaPov stories are published. I'll confirm by email first.</span>
      </label>
      <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
    </form>
  );
}
