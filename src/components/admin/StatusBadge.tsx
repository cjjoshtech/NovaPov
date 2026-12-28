import { Badge } from "@/components/ui/Badge";
import { ARTICLE_STATUS_LABELS, type ArticleStatus } from "@/lib/news/types";

const tones = { published: "success", scheduled: "info", in_review: "accent", draft: "neutral", archived: "neutral" } as const;

export function StatusBadge({ status }: { status: ArticleStatus }) {
  return <Badge tone={tones[status]}>{ARTICLE_STATUS_LABELS[status]}</Badge>;
}
