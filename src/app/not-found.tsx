import { CTAButton } from "@/components/ui/CTAButton";
import { ROUTES } from "@/lib/site";

export default function NotFound() {
  return (
    <section aria-labelledby="nf-title" className="container-np flex min-h-[60vh] items-center py-20">
      <div className="max-w-xl">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent-bright">404</p>
        <h1 id="nf-title" className="mt-3 text-h2 font-semibold text-fg">
          This page doesn&apos;t exist.
        </h1>
        <p className="mt-5 text-base leading-7 text-fg-2">
          The link may be wrong or the page may have moved.
        </p>
        <div className="mt-8">
          <CTAButton href={ROUTES.home} size="lg">
            Back to home
          </CTAButton>
        </div>
      </div>
    </section>
  );
}
