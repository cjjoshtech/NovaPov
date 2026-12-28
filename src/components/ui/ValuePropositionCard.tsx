import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";

type ValuePropositionCardProps = {
  icon: ReactNode;
  title: string;
  headline: string;
  body: string;
  note?: string;
  className?: string;
};

export function ValuePropositionCard({
  icon,
  title,
  headline,
  body,
  note,
  className = "",
}: ValuePropositionCardProps) {
  return (
    <article
      className={`group flex h-full flex-col rounded-card border border-line bg-card p-6 transition-colors duration-200 hover:border-accent/40 motion-reduce:transition-none md:p-7 ${className}`.trim()}
    >
      <div className="flex items-start justify-between gap-4">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-elevated text-accent-bright">
          {icon}
        </span>
        {note ? <Badge>{note}</Badge> : null}
      </div>
      <h3 className="mt-8 text-sm font-medium uppercase tracking-[0.16em] text-accent-bright">
        {title}
      </h3>
      <p className="mt-3 text-xl font-semibold leading-snug text-fg md:text-2xl">{headline}</p>
      <p className="mt-3 text-sm leading-6 text-fg-2 md:text-base md:leading-7">{body}</p>
    </article>
  );
}
