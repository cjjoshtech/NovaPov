"use client";

import { useActionState } from "react";
import { updateProfile } from "@/lib/auth/actions";
import { FormField } from "@/components/auth/FormField";
import { FormMessage } from "@/components/auth/FormMessage";
import { SubmitButton } from "@/components/auth/SubmitButton";

export function ProfileForm({ displayName }: { displayName: string }) {
  const [state, action] = useActionState(updateProfile, undefined);

  return (
    <form action={action} noValidate className="space-y-5">
      <FormField
        label="Name"
        name="displayName"
        autoComplete="name"
        maxLength={60}
        defaultValue={state?.values?.displayName ?? displayName}
        error={state?.fieldErrors?.displayName?.[0]}
      />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
    </form>
  );
}
