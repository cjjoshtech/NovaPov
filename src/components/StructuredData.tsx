import { CONTACT_EMAIL } from "@/lib/contact";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SOCIAL_LINKS } from "@/lib/site";

/**
 * Site structured data: WebSite name for Google plus Organization facts that are
 * actually known. Nothing is invented.
 */
export function StructuredData() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_NAME,
        alternateName: "NovaPov News",
        ...(SITE_URL ? { url: SITE_URL } : {}),
      },
      {
        "@type": "Organization",
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        email: CONTACT_EMAIL,
        ...(SITE_URL ? { url: SITE_URL } : {}),
        sameAs: SOCIAL_LINKS.map((s) => s.href),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // Escape "<" so the JSON can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
