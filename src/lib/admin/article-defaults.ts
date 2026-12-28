import type { GalleryImage } from "@/components/admin/GalleryField";
import type { ArticleStatus } from "@/lib/news/types";

export type ArticleFormValues = {
  id?: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  categoryId: string;
  status: ArticleStatus;
  scheduledFor: string | null; // ISO
  coverImageUrl: string;
  coverImageAlt: string;
  coverImageCredit: string;
  coverImageCreditUrl: string;
  videoUrl: string;
  audioUrl: string;
  extraCategoryIds: string[];
  images: GalleryImage[];
  kind: "news" | "article" | "explainer";
  commentsEnabled: boolean;
  sources: string;
  correctionNote: string;
  authorName: string;
  authorRole: string;
  isBreaking: boolean;
  isFeatured: boolean;
  showInBell: boolean;
  sendToNewsletter?: boolean;
  reviewNote: string;
  isAdmin: boolean;
  canPublishOwn?: boolean;
};

export const EMPTY_ARTICLE: ArticleFormValues = {
  title: "", slug: "", summary: "", body: "", categoryId: "", status: "draft", scheduledFor: null,
  coverImageUrl: "", coverImageAlt: "", coverImageCredit: "", coverImageCreditUrl: "", videoUrl: "", audioUrl: "", extraCategoryIds: [], images: [], kind: "news", commentsEnabled: false, sources: "", correctionNote: "",
  authorName: "", authorRole: "", isBreaking: false, isFeatured: false, showInBell: false, sendToNewsletter: false, reviewNote: "", isAdmin: false,
};

export const MAX_WORDS = 10_000;
export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);
