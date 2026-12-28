import Link from "next/link";
import type { Entity, Link as L } from "@/lib/entities/queries";

const href = (k: string, slug: string) => (k === "person" ? `/people/${slug}` : k === "company" ? `/companies/${slug}` : `/topics`);

/** Knowledge graph around one entity: it sits in the middle, its connections around it. */
export function ConnectionGraph({ center, links }: { center: Pick<Entity, "name">; links: L[] }) {
  const items = links.slice(0, 10);
  if (items.length === 0) return null;
  const W = 640, H = 420, cx = W / 2, cy = H / 2, r = 160;
  const pts = items.map((l, i) => {
    const a = (Math.PI * 2 * i) / items.length - Math.PI / 2;
    return { l, x: cx + r * 1.3 * Math.cos(a), y: cy + r * Math.sin(a) };
  });
  const short = (s: string) => (s.length > 18 ? `${s.slice(0, 17)}…` : s);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Connections of ${center.name}`} className="w-full rounded-2xl border border-line bg-card">
        {pts.map(({ l, x, y }) => (
          <g key={l.id}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="currentColor" className="text-line" strokeWidth="1.5" />
            <text x={(cx + x) / 2} y={(cy + y) / 2 - 4} textAnchor="middle" className="fill-current text-fg-2" fontSize="11">{short(l.direction === "out" ? l.relation : `${l.relation} (of)`)}</text>
          </g>
        ))}
        {pts.map(({ l, x, y }) => (
          <Link key={`n-${l.id}`} href={href(l.other.kind, l.other.slug)}>
            <circle cx={x} cy={y} r="34" className="fill-current text-elevated" stroke="currentColor" strokeWidth="1.5" />
            <text x={x} y={y + 4} textAnchor="middle" className="fill-current text-fg" fontSize="12" fontWeight="600">{short(l.other.name)}</text>
          </Link>
        ))}
        <circle cx={cx} cy={cy} r="46" className="fill-current text-accent" />
        <text x={cx} y={cy + 4} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">{short(center.name)}</text>
      </svg>
      <ul className="mt-3 flex flex-wrap gap-2">
        {items.map((l) => (
          <li key={l.id}><Link href={href(l.other.kind, l.other.slug)} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm text-fg-2 hover:text-fg">{l.direction === "out" ? `${l.relation}: ` : `${l.other.name} · ${l.relation}`}{l.direction === "out" ? l.other.name : ""}</Link></li>
        ))}
      </ul>
    </div>
  );
}
