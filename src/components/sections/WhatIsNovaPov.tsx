import { SectionHeading } from "@/components/ui/SectionHeading";

const pillars = [
  {
    title: "Focused coverage",
    body: "A clear view across technology, science, culture and gaming.",
  },
  {
    title: "Clarity",
    body: "Information presented plainly, so the point is easy to find without wading through noise.",
  },
  {
    title: "Context",
    body: "Developments placed alongside the background that explains why they matter.",
  },
  {
    title: "Information architecture",
    body: "Topics, categories and search organised so related stories are easy to follow.",
  },
  {
    title: "Trust",
    body: "A product shaped around source awareness, editorial review and honest handling of uncertainty.",
  },
  {
    title: "Discovery",
    body: "A fast path from a broad world of information to the few things worth your attention.",
  },
] as const;

export function WhatIsNovaPov() {
  return (
    <section id="what-is-novapov" aria-labelledby="what-title" className="section-np border-t border-line bg-bg-2">
      <div className="container-np grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div>
          <SectionHeading
            eyebrow="What is NovaPov?"
            id="what-title"
            title="A way to follow what is happening, and to understand it."
          />
          <p className="mt-6 max-w-xl text-base leading-7 text-fg-2 md:text-lg md:leading-8">
            NovaPov is a news platform focused on helping people
            discover, understand and continue to follow important developments in
            technology, science, culture and gaming.
          </p>
          <p className="mt-5 max-w-xl text-base leading-7 text-fg-2 md:text-lg md:leading-8">
            <span className="font-medium text-fg">Why it exists:</span> there is more information
            than anyone can follow, and a headline on its own rarely explains what is going on.
            NovaPov is being built to make the important things easier to find and easier to
            make sense of.
          </p>
        </div>

        <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
          {pillars.map((pillar, index) => (
            <li key={pillar.title} className="bg-card p-6">
              <span aria-hidden="true" className="text-xs font-medium tabular-nums text-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-lg font-semibold text-fg">{pillar.title}</h3>
              <p className="mt-2 text-sm leading-6 text-fg-2">{pillar.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
