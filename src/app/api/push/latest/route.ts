import { NextResponse } from "next/server";
import { getFrontPage } from "@/lib/news/queries";

export const revalidate = 60;

export async function GET() {
  const { breaking, top } = await getFrontPage();
  const story = breaking[0] ?? top;
  if (!story) return NextResponse.json({ title: null, url: "/" });
  return NextResponse.json({ title: story.title, url: `/news/${story.slug}` });
}
