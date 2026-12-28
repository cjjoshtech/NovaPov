import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ReactionState = {
  signedIn: boolean;
  likes: number;
  ratings: number;
  average: number | null;
  myLiked: boolean;
  myStars: number;
};

/** Totals for a story, plus what the signed-in reader has done. Totals never reveal who voted. */
export async function loadReactionState(articleId: string): Promise<ReactionState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  const { data: totals } = await supabase.rpc("story_reaction_totals", { p_article: articleId });
  const t = (Array.isArray(totals) ? totals[0] : totals) as { likes: number | string; ratings: number | string; average: number | string | null } | null;
  let myLiked = false;
  let myStars = 0;
  if (user) {
    const { data: mine } = await supabase.from("story_reactions").select("liked, stars").eq("article_id", articleId).eq("user_id", user.id).maybeSingle();
    myLiked = !!mine?.liked;
    myStars = mine?.stars ?? 0;
  }
  const ratings = Number(t?.ratings ?? 0);
  return {
    signedIn: !!user,
    likes: Number(t?.likes ?? 0),
    ratings,
    average: ratings >= 5 && t?.average != null ? Number(t.average) : null,
    myLiked,
    myStars,
  };
}
