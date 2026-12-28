"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children, pendingLabel }: { children: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-7 text-base font-medium text-white transition-colors hover:bg-accent-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
