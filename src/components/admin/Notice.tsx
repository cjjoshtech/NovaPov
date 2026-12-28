export function Notice({ notice, error }: { notice?: string; error?: string }) {
  return (
    <>
      {notice ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">{notice}</p> : null}
      {error ? <p role="alert" className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-fg">{error}</p> : null}
    </>
  );
}
export const inputCls = "w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-fg";
export const btnCls = "min-h-10 rounded-full border border-line px-4 text-sm text-fg hover:border-fg-2/50";
export const primaryBtn = "min-h-10 rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2";
export const cardCls = "rounded-2xl border border-line bg-card p-4 md:p-5";
