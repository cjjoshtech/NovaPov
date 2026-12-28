import { ImageResponse } from "next/og";
import { createPublicClient } from "@/lib/supabase/public";
import { getCategories } from "@/lib/news/queries";
import { mainOf } from "@/lib/news/categories";

export const dynamic = "force-dynamic";

const PALETTES: Record<string, [string, string, string]> = {
  technology: ["#0B1B4D", "#3B82F6", "#22D3EE"],
  science: ["#052E2B", "#10B981", "#A3E635"],
  culture: ["#4A1030", "#F43F5E", "#FB923C"],
  gaming: ["#24104F", "#8B5CF6", "#F472B6"],
};

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** An original abstract illustration for a story, drawn from its slug and section. No photos, no logos. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let main = "technology";
  let label = "NovaPov";
  try {
    const db = createPublicClient();
    const { data } = db
      ? await db.from("articles").select("category:categories!articles_category_id_fkey(slug, name, parent_id)").eq("slug", slug).eq("status", "published").maybeSingle()
      : { data: null };
    const cat = (data as { category?: { slug: string; name: string; parent_id: string | null; id?: string } | null } | null)?.category;
    if (cat) {
      const all = await getCategories();
      const full = all.find((c) => c.slug === cat.slug);
      if (full) {
        main = mainOf(all, full).slug;
        label = full.name;
      }
    }
  } catch {
    /* fall back to defaults */
  }
  const [dark, mid, light] = PALETTES[main] ?? PALETTES.technology;
  const h = hash(slug);
  const shapes = Array.from({ length: 6 }, (_, i) => {
    const r = hash(slug + i);
    return {
      size: 160 + (r % 320),
      left: (r >> 3) % 1000,
      top: (r >> 7) % 480,
      color: i % 2 ? mid : light,
      opacity: 0.16 + ((r >> 11) % 30) / 100,
      round: (r >> 5) % 3 !== 0,
    };
  });
  const angle = 110 + (h % 70);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: `linear-gradient(${angle}deg, ${dark}, #05070D)`, overflow: "hidden" }}>
        {shapes.map((s, i) => (
          <div key={i} style={{ position: "absolute", left: s.left, top: s.top, width: s.size, height: s.size, background: s.color, opacity: s.opacity, borderRadius: s.round ? 9999 : 36 }} />
        ))}
        <div style={{ position: "absolute", left: 64, bottom: 56, display: "flex", flexDirection: "column", color: "#FFFFFF" }}>
          <div style={{ fontSize: 28, letterSpacing: 6, textTransform: "uppercase", color: light, display: "flex" }}>{label}</div>
          <div style={{ fontSize: 64, fontWeight: 700, marginTop: 8, display: "flex" }}>NovaPov</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" } },
  );
}
