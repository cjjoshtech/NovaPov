import { StoryForm } from "@/components/creators/StoryForm";
import { requireCreator } from "@/lib/creators/guard";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "New story" };

export default async function NewStoryPage() {
  const { user } = await requireCreator();
  const supabase = await createClient();
  const [{ data }, { data: prof }] = await Promise.all([
    supabase.from("categories").select("id, name, parent_id").eq("is_active", true).order("sort_order"),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);
  return (
    <div>
      <h1 className="text-2xl font-semibold text-fg md:text-3xl">New story</h1>
      <p className="mt-2 text-fg-2">Write your story, save it as a draft, and send it for review when it is ready.</p>
      <StoryForm
        byline={(prof?.display_name as string | null) ?? "You"}
        story={{ title: "", summary: "", body: "", categoryId: "", coverImageUrl: "", coverImageAlt: "", coverImageCredit: "", coverImageCreditUrl: "", extraCategoryIds: [], images: [], sources: "", commentsEnabled: false }}
        categories={(data ?? []) as { id: string; name: string; parent_id: string | null }[]}
      />
    </div>
  );
}
