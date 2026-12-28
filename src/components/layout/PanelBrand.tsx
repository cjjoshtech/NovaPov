/** Logo ring + title block at the top of the admin and creator panels. */
export function PanelBrand({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className="relative h-10 w-10 shrink-0">
        <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_200deg,#00d9ff,#6d5efc_55%,#d9b8ff)] [mask:radial-gradient(circle,transparent_56%,#000_58%)]" />
        <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_14px_3px_rgba(255,255,255,.55)]" />
      </span>
      <span className="min-w-0">
        <span className="block text-[0.95rem] font-semibold leading-tight text-fg">{title}</span>
        <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-accent-bright">{sub}</span>
      </span>
    </div>
  );
}
