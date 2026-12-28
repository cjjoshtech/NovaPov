import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CONTENT_PAGES } from "@/lib/pages-content";
import { CONTACT_EMAIL } from "@/lib/contact";
import { ContactForm } from "@/components/contact/ContactForm";
import { ROUTES, SOCIAL_LINKS } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return CONTENT_PAGES.map((page) => ({ slug: page.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = CONTENT_PAGES.find((item) => item.slug === slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.intro,
    alternates: { canonical: `/${page.slug}` },
  };
}

/** Turns the contact email into a mailto link wherever it appears in a line. */
function withEmail(text: string) {
  const parts = text.split(CONTACT_EMAIL);
  return parts.flatMap((part, i) =>
    i === 0
      ? [part]
      : [
          <a key={i} href={`mailto:${CONTACT_EMAIL}`} className="text-accent-bright underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>,
          part,
        ],
  );
}

export default async function ContentRoute({ params }: Props) {
  const { slug } = await params;
  const page = CONTENT_PAGES.find((item) => item.slug === slug);
  if (!page) notFound();

  return (
    <article aria-labelledby="page-title" className="container-np py-14 md:py-20">
      <div className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent-bright">{page.title}</p>
        <h1 id="page-title" className="mt-3 text-h2 font-semibold text-fg text-balance">
          {page.heading}
        </h1>
        <p className="mt-5 text-base leading-7 text-fg-2 md:text-lg md:leading-8">{page.intro}</p>
        {page.updated ? <p className="mt-3 text-sm text-fg-2">Last updated {page.updated}</p> : null}

        {page.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="text-xl font-semibold text-fg">{section.heading}</h2>
            {section.paragraphs?.map((text) => (
              <p key={text} className="mt-3 leading-7 text-fg-2">
                {withEmail(text)}
              </p>
            ))}
            {section.items ? (
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-fg-2">
                {section.items.map((text) => (
                  <li key={text}>{withEmail(text)}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        {page.slug === "contact" ? (
          <ul className="mt-6 flex flex-wrap gap-2">
            {SOCIAL_LINKS.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-medium text-fg hover:border-fg-2/50">
                  {s.label === "WhatsApp" ? "Join our WhatsApp channel" : `Follow on ${s.label}`}
                </a>
              </li>
            ))}
          </ul>
        ) : null}

        {page.slug === "contact" ? (
          <section className="mt-10 rounded-2xl border border-line bg-card p-5 md:p-6">
            <h2 className="text-xl font-semibold text-fg">Send us a message</h2>
            <ContactForm />
          </section>
        ) : null}

        <p className="mt-12 text-sm">
          <Link href={ROUTES.home} className="text-fg underline underline-offset-4">
            Back to home
          </Link>
        </p>
      </div>
    </article>
  );
}
