import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { cleanConfig, DEFAULT_CONFIG } from "@/lib/links/config";
import { LinkPageView } from "@/components/links/LinkPageView";

export const metadata: Metadata = {
  title: "NovaPov links",
  description: "Every NovaPov page and social account in one place. Understand the world. Faster.",
};

export default async function LinksPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("link_page").select("config").eq("id", 1).maybeSingle();
  const config = data?.config ? cleanConfig(data.config) : DEFAULT_CONFIG;
  // Covers the site header and tab bar so the page looks the same wherever the link is opened.
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      <LinkPageView config={config} />
    </div>
  );
}
