import type { ReactNode } from "react";
import { requireCreator } from "@/lib/creators/guard";
import { CreatorNav } from "@/components/creators/CreatorNav";
import { PanelBrand } from "@/components/layout/PanelBrand";
import { PANEL_CSS } from "@/lib/panel-theme";

export const metadata = { title: { default: "Creator panel", template: "%s · Creator" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CreatorLayout({ children }: { children: ReactNode }) {
  const { creator } = await requireCreator();
  return (
    <div className="np-panel container-np py-8 md:py-12">
      <style>{PANEL_CSS}</style>
      <div className="np-hero relative overflow-hidden rounded-3xl border border-line bg-card p-5 md:p-7">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-indigo-500/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 left-10 h-44 w-44 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <PanelBrand title="Creator Studio" sub={`@${creator.handle}`} />
          <span className="np-chip"><i className="np-dot" />Approved creator</span>
        </div>
        <p className="relative mt-4 max-w-xl text-sm text-fg-2">Write your stories here. The NovaPov team reviews every story before it goes live.</p>
      </div>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[14rem_minmax(0,1fr)]">
        <aside className="min-w-0 md:sticky md:top-24 md:self-start"><CreatorNav handle={creator.handle} /></aside>
        <div className="min-w-0 max-w-3xl [&_*]:break-words">{children}</div>
      </div>
    </div>
  );
}
