import type { FormState } from "@/lib/auth/state";

/** Form-level feedback. Field-level errors are shown next to each field. */
export function FormMessage({ state }: { state: FormState }) {
  if (!state?.message) return <div aria-live="polite" className="min-h-0" />;

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm leading-6 text-fg">
        {state.message}
      </div>
    );
  }
  return (
    <div role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm leading-6 text-fg">
      {state.message}
    </div>
  );
}
