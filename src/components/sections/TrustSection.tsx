import { CTAButton } from "@/components/ui/CTAButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { ROUTES } from "@/lib/site";

const principles = [
  {
    title: "Accuracy over volume",
    body: "Getting it right matters more than publishing the most. Fewer, better-checked stories beat a flood.",
  },
  {
    title: "Context over sensationalism",
    body: "Stories are framed to inform, not to provoke. Background comes before drama.",
  },
  {
    title: "Source-aware workflows",
    body: "Where information comes from is part of the work, and it should be clear how a story was put together.",
  },
  {
    title: "Human editorial control",
    body: "People decide what is published. NovaPov is not an autonomous AI newsroom.",
  },
  {
    title: "Honest about uncertainty",
    body: "When something is unconfirmed or still developing, the story should say so plainly.",
  },
  {
    title: "Corrections and updates",
    body: "When something changes or turns out to be wrong, it is updated openly rather than quietly altered.",
  },
] as const;

export function TrustSection() {
  return (
    <section id="trust" aria-labelledby="trust-title" className="section-np border-t border-line">
      <div className="container-np grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            eyebrow="Trust & editorial philosophy"
            id="trust-title"
            title="Clarity is earned, not claimed."
            description="These are the principles NovaPov is being built around, and the standard its editorial workflow is meant to be held to as it takes shape."
          />
          <div className="mt-8">
            <CTAButton href={ROUTES.editorialStandards} variant="secondary">
              Editorial standards
              <ArrowRightIcon className="h-4 w-4" />
            </CTAButton>
          </div>
        </div>

        <ol className="divide-y divide-line border-y border-line">
          {principles.map((principle, index) => (
            <li key={principle.title} className="grid gap-3 py-6 sm:grid-cols-[3rem_1fr] sm:gap-6 md:py-7">
              <span aria-hidden="true" className="text-sm font-medium tabular-nums text-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-lg font-semibold text-fg md:text-xl">{principle.title}</h3>
                <p className="mt-2 text-sm leading-6 text-fg-2 md:text-base md:leading-7">
                  {principle.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
