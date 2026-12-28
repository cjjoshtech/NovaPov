import { SectionHeading } from "@/components/ui/SectionHeading";
import { ValuePropositionCard } from "@/components/ui/ValuePropositionCard";
import { ClarityIcon, ContextIcon, GlobeIcon, SpeedIcon, TrustIcon } from "@/components/ui/Icons";

export function WhyNovaPov() {
  return (
    <section id="why-novapov" aria-labelledby="why-title" className="section-np border-t border-line">
      <div className="container-np">
        <SectionHeading
          eyebrow="Why NovaPov?"
          id="why-title"
          title="Five principles behind the product."
          description="Short, deliberate, and written as what NovaPov is designed to do."
        />

        <div className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2 lg:grid-cols-6">
          <ValuePropositionCard
            className="lg:col-span-3"
            icon={<GlobeIcon className="h-5 w-5" />}
            title="Focused"
            headline="Four subjects, done well."
            body="Important developments in technology, science, culture and gaming."
          />
          <ValuePropositionCard
            className="lg:col-span-3"
            icon={<ClarityIcon className="h-5 w-5" />}
            title="Clear"
            headline="Easy to understand."
            body="Information presented in a way that is simple to follow, without unnecessary complexity."
          />
          <ValuePropositionCard
            className="lg:col-span-2"
            icon={<ContextIcon className="h-5 w-5" />}
            title="Contextual"
            headline="Stories with their background."
            body="The long-term direction is to connect current developments with deeper context and related information."
            note="Direction"
          />
          <ValuePropositionCard
            className="lg:col-span-2"
            icon={<TrustIcon className="h-5 w-5" />}
            title="Trust-focused"
            headline="Built around source awareness."
            body="Designed around verification, editorial review and the responsible presentation of information."
          />
          <ValuePropositionCard
            className="md:col-span-2 lg:col-span-2"
            icon={<SpeedIcon className="h-5 w-5" />}
            title="Fast"
            headline="Quick to what matters."
            body="An experience designed to get you to the information that matters without delay."
          />
        </div>
      </div>
    </section>
  );
}
