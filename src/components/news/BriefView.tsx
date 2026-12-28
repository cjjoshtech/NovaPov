import Link from "next/link";
import type { PublicBrief } from "@/lib/brief/public";

export function BriefView({ brief }: { brief: PublicBrief }) {
  return (
    <article className="mt-6">
      <p className="text-sm font-medium uppercase tracking-[0.12em] text-accent-bright"><time dateTime={brief.brief_date}>{brief.brief_date}</time></p>
      <h2 className="mt-2 text-2xl font-semibold text-fg">{brief.title}</h2>
      {brief.intro ? <p className="mt-3 text-lg leading-8 text-fg-2">{brief.intro}</p> : null}
      <ol className="mt-6 space-y-4">
        {brief.items.map((i) => (
          <li key={i.position} className="rounded-2xl border border-line bg-card p-5">
            <h3 className="text-lg font-semibold leading-snug text-fg"><Link href={i.href} className="underline-offset-4 hover:underline">{i.title}</Link></h3>
            {i.summary ? <p className="mt-2 text-fg-2">{i.summary}</p> : null}
            {i.note ? <p className="mt-2 text-sm text-fg-2"><strong className="text-fg">Why it matters:</strong> {i.note}</p> : null}
          </li>
        ))}
        {brief.items.length === 0 ? <li className="text-fg-2">This brief has no stories.</li> : null}
      </ol>
    </article>
  );
}
