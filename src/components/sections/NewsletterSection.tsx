import { NewsletterForm } from "@/components/sections/NewsletterForm";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function NewsletterSection() {
  return (
    <section id="newsletter" aria-labelledby="newsletter-title" className="section-np border-t border-line bg-bg-2">
      <div className="container-np grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <SectionHeading
          eyebrow="Newsletter"
          id="newsletter-title"
          title="Stay informed."
          description="Get important developments and NovaPov updates delivered to your inbox."
        />
        <div className="rounded-2xl border border-line bg-card p-5 md:p-8">
          <NewsletterForm />
        </div>
      </div>
    </section>
  );
}
