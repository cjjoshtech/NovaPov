import { CTAButton } from "@/components/ui/CTAButton";
import { Badge } from "@/components/ui/Badge";
import { GlobeGraphic } from "@/components/ui/GlobeGraphic";
import { ArrowRightIcon, ContextIcon, GlobeIcon, TrustIcon } from "@/components/ui/Icons";
import { ROUTES, SITE_TAGLINE } from "@/lib/site";

const signals = [
  { icon: GlobeIcon, label: "Four focused sections" },
  { icon: ContextIcon, label: "Built around context" },
  { icon: TrustIcon, label: "Source-aware by design" },
] as const;

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      {/* soft vignette, not a gradient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[40rem] bg-[radial-gradient(60%_50%_at_75%_0%,rgba(124,58,237,0.12),transparent_70%)]"
      />

      <div className="container-np relative grid items-center gap-12 pb-16 pt-12 md:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:pb-24 lg:pt-24">
        <div>
          <div className="animate-rise">
            <Badge tone="accent">{SITE_TAGLINE}</Badge>
          </div>

          <h1
            id="hero-title"
            className="animate-rise mt-6 text-display font-semibold text-fg text-balance"
            style={{ animationDelay: "60ms" }}
          >
            Understand the world.{" "}
            <span className="text-accent-bright">Faster.</span>
          </h1>

          <p
            className="animate-rise mt-6 max-w-xl text-lg leading-8 text-fg-2 text-pretty md:text-xl md:leading-9"
            style={{ animationDelay: "120ms" }}
          >
            NovaPov covers technology, science, culture and gaming. It is designed to help you
            discover the developments that matter, and to understand the context behind them
            instead of stopping at the headline.
          </p>

          <div
            className="animate-rise mt-9 flex flex-col gap-3 sm:flex-row"
            style={{ animationDelay: "180ms" }}
          >
            <CTAButton href={ROUTES.getStarted} size="lg">
              Get Started
              <ArrowRightIcon className="h-4 w-4" />
            </CTAButton>
            <CTAButton href={ROUTES.news} variant="secondary" size="lg">
              Read News
            </CTAButton>
          </div>

          <p
            className="animate-rise mt-6 max-w-md text-sm leading-6 text-fg-2"
            style={{ animationDelay: "240ms" }}
          >
            NovaPov is in active development. The news experience is being built in stages.
          </p>
        </div>

        <div className="animate-rise relative mx-auto w-full max-w-[22rem] sm:max-w-[28rem] lg:max-w-none" style={{ animationDelay: "160ms" }}>
          <GlobeGraphic className="h-auto w-full" />
        </div>
      </div>

      <div className="container-np relative pb-4">
        <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          {signals.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-3 bg-bg-2 px-5 py-4 text-sm font-medium text-fg"
            >
              <Icon className="h-5 w-5 shrink-0 text-accent-bright" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
