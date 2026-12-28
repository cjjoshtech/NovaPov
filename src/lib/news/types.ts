export type ArticleStatus = "draft" | "in_review" | "scheduled" | "published" | "archived";

export type Category = { id: string; slug: string; name: string; parent_id: string | null };

export type ArticleImage = { url: string; caption: string; credit?: string; creditUrl?: string };

export type ArticleSource = { title: string; url: string };

/** What list pages need (no body). */
export type ArticleSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  published_at: string | null;
  author_name: string | null;
  author_role: string | null;
  is_breaking: boolean;
  kind: "news" | "article" | "explainer";
  reading_minutes: number | null;
  why_it_matters: string | null;
  category: { slug: string; name: string } | null;
};

export type ArticleFull = ArticleSummary & {
  body: string;
  sources: ArticleSource[];
  correction_note: string | null;
  corrected_at: string | null;
  updated_at: string;
  comments_enabled: boolean;
  images: ArticleImage[];
  cover_image_credit: string | null;
  cover_image_credit_url: string | null;
  video_url: string | null;
  audio_url: string | null;
  author_avatar_url: string | null;
};

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = {
  draft: "Draft",
  in_review: "In review",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
};

/** The 16 editorial lifecycle states (master spec #289). Only humans can enter the starred ones. */
export const LIFECYCLE_STATES = [
  "discovered", "researching", "sources_collected", "verification_needed", "draft_generating", "draft_ready", "automated_quality_check",
  "pending_admin_review", "revision_requested", "rejected", "approved", "scheduled_by_admin", "published_by_admin", "unpublished", "corrected", "archived",
] as const;
export type LifecycleState = (typeof LIFECYCLE_STATES)[number];
export const LIFECYCLE_LABELS: Record<LifecycleState, string> = {
  discovered: "Discovered", researching: "Researching", sources_collected: "Sources collected", verification_needed: "Verification needed",
  draft_generating: "Draft generating", draft_ready: "Draft ready", automated_quality_check: "Automated quality check",
  pending_admin_review: "Pending admin review", revision_requested: "Revision requested", rejected: "Rejected", approved: "Approved",
  scheduled_by_admin: "Scheduled by admin", published_by_admin: "Published by admin", unpublished: "Unpublished", corrected: "Corrected", archived: "Archived",
};
export const HUMAN_ONLY_STATES: readonly LifecycleState[] = ["revision_requested", "rejected", "approved", "scheduled_by_admin", "published_by_admin", "unpublished", "corrected"];
