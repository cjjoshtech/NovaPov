import { CTAButton } from "@/components/ui/CTAButton";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { ROUTES, SITE_PROMISE } from "@/lib/site";

export function FinalCTA() {
  return (
    <section aria-labelledby="final-cta-title" className="section-np border-t border-line">
      <div className="container-np">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-card px-6 py-14 text-center md:px-12 md:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_70%_at_50%_0%,rgba(124,58,237,0.14),transparent_70%)]"
          />
          <div className="relative mx-auto max-w-2xl">
            <h2 id="final-cta-title" className="text-h2 font-semibold text-fg text-balance">
              {SITE_PROMISE}
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-fg-2 md:text-lg md:leading-8">
              Explore NovaPov and discover a clearer way to follow what matters.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <CTAButton href={ROUTES.getStarted} size="lg">
                Get Started
                <ArrowRightIcon className="h-4 w-4" />
              </CTAButton>
              <CTAButton href={ROUTES.news} variant="secondary" size="lg">
                Read News
              </CTAButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
