import { Badge } from "@/components/ui/Badge";
import { LogoMark } from "@/components/ui/Logo";
import { SearchIcon } from "@/components/ui/Icons";
import { SectionHeading } from "@/components/ui/SectionHeading";

/**
 * Illustrative preview of the intended NovaPov reading experience.
 * Every story below is fictional sample content and is labelled "Demo".
 * The preview is a single image-like region for assistive technology so that
 * sample headlines are never read out as if they were published reporting,
 * and nothing inside it looks or behaves like a working control.
 */

const sidebarCategories = ["All stories", "AI", "Technology", "Business", "World", "Climate"] as const;

const latest = [
  { category: "Technology", headline: "A fictional chip-design consortium publishes an open test plan" },
  { category: "Business", headline: "A sample mid-size retailer restructures its regional supply routes" },
  { category: "Science", headline: "An invented research team reports early results from a coastal survey" },
] as const;

const timeline = [
  { label: "Pilot announced", detail: "Sample event" },
  { label: "First phase completes", detail: "Sample event" },
  { label: "Second phase begins", detail: "Sample event" },
] as const;

export function ProductPreview() {
  return (
    <section id="experience" aria-labelledby="preview-title" className="section-np border-t border-line bg-bg-2">
      <div className="container-np">
        <SectionHeading
          eyebrow="The experience"
          id="preview-title"
          title="A first look at how NovaPov is meant to read."
          description="An illustration of the reading experience NovaPov is being designed around. Every story shown is fictional sample content, not published reporting."
        />

        <div className="mt-12 md:mt-16">
          <div
            role="img"
            aria-label="Illustration of the NovaPov reading experience: a search bar, category navigation, a featured story, a latest-stories list and a context panel. All content shown is fictional sample content."
            className="overflow-hidden rounded-2xl border border-line bg-bg shadow-[0_40px_80px_-40px_rgba(0,0,0,0.9)]"
          >
            {/* app bar */}
            <div aria-hidden="true" className="flex items-center gap-3 border-b border-line bg-card px-4 py-3 md:px-5">
              <span className="flex items-center gap-2 text-fg">
                <LogoMark className="h-5 w-5" />
                <span className="hidden text-sm font-semibold sm:inline">NovaPov</span>
              </span>
              <span className="flex h-9 flex-1 items-center gap-2 rounded-full border border-line bg-bg px-3.5 text-sm text-fg-2">
                <SearchIcon className="h-4 w-4 shrink-0" />
                <span className="truncate">Search topics, events and stories</span>
              </span>
              <Badge tone="accent">Demo</Badge>
            </div>

            <div aria-hidden="true" className="grid lg:grid-cols-[11.5rem_minmax(0,1fr)_17rem]">
              {/* categories: sidebar on desktop, chips on small screens */}
              <div className="border-b border-line p-4 lg:border-b-0 lg:border-r lg:p-5">
                <p className="hidden text-xs font-medium uppercase tracking-[0.16em] text-fg-2 lg:block">
                  Categories
                </p>
                <ul className="flex flex-wrap gap-2 lg:mt-4 lg:flex-col lg:gap-1">
                  {sidebarCategories.map((name, index) => (
                    <li
                      key={name}
                      className={`rounded-full px-3 py-1.5 text-sm lg:rounded-lg lg:py-2 ${
                        index === 0
                          ? "bg-elevated font-medium text-fg"
                          : "border border-line text-fg-2 lg:border-transparent"
                      }`}
                    >
                      {name}
                    </li>
                  ))}
                </ul>
              </div>

              {/* feed */}
              <div className="min-w-0 p-4 md:p-6">
                <article className="rounded-xl border border-line bg-card p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="info">Energy</Badge>
                    <Badge>Demo story</Badge>
                  </div>
                  <h3 className="mt-4 text-xl font-semibold leading-snug text-fg md:text-2xl">
                    A fictional regional grid operator moves its battery-storage pilot into a second phase
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-fg-2 md:text-base md:leading-7">
                    Sample summary text. This paragraph shows where a short, plain-language explanation
                    of the development would sit, followed by the background that explains why it matters.
                  </p>
                </article>

                <p className="mb-3 mt-7 text-xs font-medium uppercase tracking-[0.16em] text-fg-2">
                  Latest
                </p>
                <ul className="divide-y divide-line border-y border-line">
                  {latest.map((item) => (
                    <li key={item.headline} className="py-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-fg-2">
                        <span className="font-medium text-accent-bright">{item.category}</span>
                        <span className="text-muted">/</span>
                        <span>Demo story</span>
                      </div>
                      <p className="mt-1.5 text-[0.9375rem] font-medium leading-snug text-fg md:text-base">
                        {item.headline}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* context panel */}
              <div className="border-t border-line bg-bg-2/60 p-4 md:p-6 lg:border-l lg:border-t-0 lg:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-fg-2">Context</p>
                  <Badge>Future direction</Badge>
                </div>
                <p className="mt-3 text-sm leading-6 text-fg-2">
                  A concept of how background and related events could sit beside a story.
                </p>
                <ol className="mt-5 space-y-4 border-l border-line pl-4">
                  {timeline.map((event) => (
                    <li key={event.label} className="relative">
                      <span className="absolute -left-[1.3125rem] top-1.5 h-2 w-2 rounded-full bg-accent-bright" />
                      <p className="text-sm font-medium text-fg">{event.label}</p>
                      <p className="text-xs text-fg-2">{event.detail}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          <p className="mt-4 text-sm leading-6 text-fg-2">
            Illustrative demo only. Names, events and headlines are invented, and none of this is
            real NovaPov reporting.
          </p>
        </div>
      </div>
    </section>
  );
}
