import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireEditor } from "@/lib/auth/session";
import { VideoMaker, type VStory } from "@/components/admin/VideoMaker";
import { HyperFramesPack } from "@/components/admin/HyperFramesPack";

export const metadata: Metadata = { title: "Video maker" };
export const dynamic = "force-dynamic";

export default async function VideoMakerPage() {
  await requireEditor();
  const supabase = await createClient();
  const { data } = await supabase
    .from("articles")
    .select("id, title, summary, why_it_matters, cover_image_url, images, body, category:categories!articles_category_id_fkey(name)")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(15);
  const stories: VStory[] = (data ?? []).map((r) => {
    const imgs = Array.isArray(r.images) ? (r.images as { url?: unknown }[]).map((i) => i?.url).filter((u): u is string => typeof u === "string") : [];
    const sentences = String(r.summary ?? "").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    if (r.why_it_matters) sentences.push(String(r.why_it_matters).trim());
    const more = String(r.body ?? "").replace(/\[\[image:\d+\]\]/g, " ").replace(/\+\+/g, "").replace(/^#{1,3}\s*/gm, "").replace(/[*_>]/g, "").replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.length > 20 && x.length < 300 && !sentences.includes(x)).slice(0, 60);
    return { id: r.id as string, title: r.title as string, points: sentences.slice(0, 4), more, tag: (Array.isArray(r.category) ? r.category[0]?.name : (r.category as { name?: string } | null)?.name) ?? "", cover: (r.cover_image_url as string | null) ?? "", images: imgs };
  });
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const { data: wk } = await supabase.from("articles").select("title, cover_image_url").eq("status", "published").gte("published_at", since).order("published_at", { ascending: false }).limit(8);
  const wkRows = (wk ?? []) as { title: string; cover_image_url: string | null }[];
  const wkCovers = wkRows.map((r) => r.cover_image_url).filter((u): u is string => !!u);
  const all: VStory[] = wkRows.length
    ? [{ id: "recap", title: "NovaPov weekly recap: the stories that mattered this week", points: wkRows.slice(0, 5).map((r) => r.title), cover: wkCovers[0] ?? "", images: wkCovers.slice(1, 7) }, ...stories]
    : stories;
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Video maker</h1>
      <p className="mt-3 max-w-2xl text-fg-2">
        Pick a story and make a vertical news video from its pictures, headline and key points, with the NovaPov logo. It is made right here on your phone, costs nothing, and saves to the video library as a hidden draft. Every video is 1 minute long. If your voiceover is longer, the video stretches to match it.
      </p>
      <VideoMaker stories={all} />
      <HyperFramesPack stories={stories} />
    </>
  );
}
