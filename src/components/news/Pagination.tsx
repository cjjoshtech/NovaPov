import Link from "next/link";
import { PAGE_SIZE } from "@/lib/news/queries";

export function Pagination({ basePath, page, total }: { basePath: string; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const href = (p: number) => (p <= 1 ? basePath : `${basePath}?page=${p}`);
  const cls = "inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-medium text-fg transition-colors hover:border-fg-2/50";
  return (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4">
      {page > 1 ? <Link href={href(page - 1)} rel="prev" className={cls}>Newer</Link> : <span />}
      <span className="text-sm text-fg-2">Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} rel="next" className={cls}>Older</Link> : <span />}
    </nav>
  );
}
