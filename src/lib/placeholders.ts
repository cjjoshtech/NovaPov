/**
 * Destinations that exist in navigation but are not built yet.
 * Each gets an honest "not available yet" page instead of a dead link.
 * Privacy and Terms deliberately contain no legal text until real documents exist.
 */
export type PlaceholderPage = {
  slug: string;
  title: string;
  heading: string;
  body: string;
};

export const PLACEHOLDER_PAGES: PlaceholderPage[] = [
  {
    slug: "about",
    title: "About",
    heading: "An About page is coming.",
    body: "A full page about NovaPov and the people behind it has not been written yet.",
  },
  {
    slug: "editorial-standards",
    title: "Editorial Standards",
    heading: "Editorial standards are being written.",
    body: "The full standards are not published yet. The principles NovaPov is being built around are summarised on the home page.",
  },
  {
    slug: "privacy",
    title: "Privacy",
    heading: "A privacy policy has not been published yet.",
    body: "NovaPov does not yet collect personal information through this page. A full privacy policy will be published before any accounts or subscriptions open.",
  },
  {
    slug: "terms",
    title: "Terms",
    heading: "Terms have not been published yet.",
    body: "Terms of use will be published before accounts open.",
  },
  {
    slug: "contact",
    title: "Contact",
    heading: "A contact channel is not set up yet.",
    body: "NovaPov does not have a public contact channel yet. One will be added here when it exists.",
  },
];
