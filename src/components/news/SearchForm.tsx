import { SearchIcon } from "@/components/ui/Icons";
import { SearchSuggest } from "@/components/news/SearchSuggest";

export function SearchForm({ defaultValue = "", autoFocus = false, id = "q", children }: { defaultValue?: string; autoFocus?: boolean; id?: string; children?: React.ReactNode }) {
  return (
    <form action="/search" method="get" role="search" className="flex flex-wrap gap-3">
      <label htmlFor={id} className="sr-only">Search stories</label>
      <div className="relative flex-1">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-fg-2" />
        <input
          id={id}
          name="q"
          type="search"
          defaultValue={defaultValue}
          autoFocus={autoFocus}
          maxLength={100}
          placeholder="Search topics and stories"
          className="min-h-12 w-full rounded-full border border-line bg-bg pl-12 pr-5 text-base text-fg placeholder:text-fg-2/70 hover:border-fg-2/50 focus-visible:border-accent-bright"
        />
        <SearchSuggest inputId={id} />
      </div>
      {children}
      <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 text-base font-medium text-white transition-colors hover:bg-accent-2">
        Search
      </button>
    </form>
  );
}
