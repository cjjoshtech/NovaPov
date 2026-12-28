/**
 * Written pages: About, Editorial Standards, Privacy, Terms, Contact.
 * Plain data so they are easy to edit without touching layout code.
 */
import { CONTACT_EMAIL } from "@/lib/contact";

export type PageSection = { heading: string; paragraphs?: string[]; items?: string[] };
export type ContentPage = {
  slug: string;
  title: string;
  heading: string;
  intro: string;
  updated?: string;
  sections: PageSection[];
};

const UPDATED = "11 October 2026";

export const CONTENT_PAGES: ContentPage[] = [
  {
    slug: "about",
    title: "About",
    heading: "Understand the world. Faster.",
    intro:
      "NovaPov is a news site covering technology, science, culture and gaming. We help you find the developments that matter and understand the context behind them, without the noise.",
    sections: [
      {
        heading: "What we do",
        paragraphs: [
          "We publish news and short explainers across technology, science, culture and gaming. Each story is written to be quick to read and clear about what is known and what is not.",
        ],
      },
      {
        heading: "How we work",
        items: [
          "Every story shows who wrote it.",
          "No story goes live until the owner or a senior administrator has approved it.",
          "Breaking is a label we use only for developments that are urgent and still unfolding.",
        ],
      },
      {
        heading: "Who runs NovaPov",
        paragraphs: [
          "NovaPov is an independent platform for readers around the world. You can read how we decide what to publish on our Editorial Standards page, and reach us any time through our Contact page.",
        ],
      },
    ],
  },
  {
    slug: "editorial-standards",
    title: "Editorial Standards",
    heading: "How NovaPov decides what to publish.",
    intro: "These are the rules we hold ourselves to. If we fall short of them, tell us.",
    updated: UPDATED,
    sections: [
      {
        heading: "Accuracy and sourcing",
        items: [
          "We separate fact from analysis, and say clearly when something is unconfirmed or disputed.",
          "Quotes are used only when we can verify them, and are never invented or altered.",
        ],
      },
      {
        heading: "Review before publishing",
        paragraphs: [
          "Writers and editors can draft and submit stories. Only the owner or a super administrator can publish. A story can be sent back with notes before it goes live.",
        ],
      },
      {
        heading: "Bylines",
        paragraphs: [
          "Each story names its author and their role. Stories prepared by the team without a single named writer are credited to the NovaPov Desk.",
        ],
      },
      {
        heading: "Breaking news",
        paragraphs: [
          "The Breaking label and banner are reserved for urgent developments. Breaking stories may be updated quickly, and we note significant updates on the story.",
        ],
      },
      {
        heading: "Corrections",
        paragraphs: [
          "When we get something wrong we fix it and say what changed. To report an error, email " + CONTACT_EMAIL + " with the link to the story and what you believe is wrong.",
        ],
      },
      {
        heading: "Independence",
        paragraphs: [
          "Advertisers, sources and partners do not decide what we publish. If a story involves a commercial relationship, we will say so.",
        ],
      },
    ],
  },
  {
    slug: "how-we-report",
    title: "How we report",
    heading: "How NovaPov prepares its stories.",
    intro: "A plain description of how our news is made, so you can judge them for yourself.",
    updated: "27 October 2026",
    sections: [
      {
        heading: "Where the facts come from",
        items: [
          "Stories are built from publicly available sources, such as company announcements, official data, regulators, research reports and other published reporting.",
          "We say in the text who reported or announced something, and when. We do not invent quotes, figures or sources.",
          "Numbers are given as the source states them. When two sources disagree, or a figure comes from a company's own claims, we say so.",
        ],
      },
      {
        heading: "What we try to be clear about",
        items: [
          "What is confirmed and what is only reported, tipped or planned.",
          "What a result does not show, so a headline is not read as more than it is.",
          "That our explainers give context, while news reports what has happened.",
        ],
      },
      {
        heading: "How AI is used",
        paragraphs: [
          "NovaPov uses AI tools to help research and draft some of its stories from public sources. NovaPov's editors are responsible for what is published.",
        ],
      },
      {
        heading: "Images",
        paragraphs: [
          "Many of our story images are original illustrations made for NovaPov. They are not photographs of the events described, and they are labelled as NovaPov illustrations.",
        ],
      },
      {
        heading: "Updates and corrections",
        paragraphs: [
          "If we get something wrong, we correct it and say what changed. See our Corrections page, or tell us about a mistake through the Report a problem page or the Contact page.",
        ],
      },
      {
        heading: "Advice",
        paragraphs: [
          "Stories about money, markets, health or law are information, not advice. Please check with a qualified person before you act on them.",
        ],
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    heading: "Your privacy.",
    intro:
      "This policy explains what personal information NovaPov collects, why, and the choices you have. It is written in plain language on purpose.",
    updated: UPDATED,
    sections: [
      {
        heading: "Who is responsible",
        paragraphs: ["NovaPov is responsible for your information. You can reach us through our Contact page."],
      },
      {
        heading: "What we collect",
        items: [
          "Account: your email address, display name and password. Your password is stored in a protected (hashed) form. We cannot read it.",
          "Saved stories: the stories you bookmark while signed in.",
          "Newsletter: your email address and whether you have confirmed your subscription.",
          "Notifications: if you turn on alerts, your browser provides a notification address so we can send them. You can turn this off in your browser at any time.",
          "Messages: anything you send us through the contact form or by email, including your name and email address.",
          "Technical data: like most sites, our hosting provider records basic request details such as IP address, browser type and pages requested, for security and reliability.",
        ],
      },
      {
        heading: "Why we use it",
        items: [
          "To run your account and keep you signed in.",
          "To send the newsletter or alerts you asked for.",
          "To answer your messages and corrections.",
          "To keep the site secure and working.",
        ],
        paragraphs: ["We do not sell your personal information."],
      },
      {
        heading: "Who we share it with",
        paragraphs: [
          "We use service providers to run NovaPov: Supabase (database and sign-in) and Vercel (hosting). They process data on our behalf. We may also disclose information if the law requires it.",
        ],
      },
      {
        heading: "How long we keep it",
        paragraphs: [
          "Account and saved-story data is kept while your account exists. Newsletter details are kept until you unsubscribe. Emails you send us are kept as long as needed to deal with your message.",
        ],
      },
      {
        heading: "Your rights",
        paragraphs: [
          "You can ask to access, correct or delete your information, object to how it is used, and withdraw consent. Every newsletter has an unsubscribe link. To use any of these rights, send us a message through the Contact page.",
        ],
      },
      {
        heading: "Children",
        paragraphs: ["NovaPov is not meant for children under 13 and we do not knowingly collect their information."],
      },
      {
        heading: "Changes",
        paragraphs: ["If we change this policy we will update the date at the top of this page."],
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms of Use",
    heading: "Terms of use.",
    intro: "By using NovaPov you agree to these terms. If you do not agree, please do not use the site.",
    updated: UPDATED,
    sections: [
      {
        heading: "Using NovaPov",
        paragraphs: ["You may read NovaPov and share links to our stories. You must use the site lawfully and not interfere with it or other people's use of it."],
      },
      {
        heading: "Accounts",
        items: [
          "Give accurate information and keep your password private.",
          "You are responsible for activity on your account.",
          "We may suspend or close accounts that break these terms or harm the site or others.",
        ],
      },
      {
        heading: "Our content",
        paragraphs: [
          "NovaPov stories, design and branding belong to NovaPov or are used with permission. You may quote short extracts with a clear credit and a link back. Do not copy whole stories, or scrape the site at scale, without our written permission.",
        ],
      },
      {
        heading: "Not advice",
        paragraphs: [
          "Our stories are for general information. They are not financial, legal, medical or other professional advice. Check important details with a qualified professional before you act.",
        ],
      },
      {
        heading: "Accuracy and availability",
        paragraphs: [
          "We work hard to be accurate but cannot promise that everything is complete or free of error. The site may be unavailable at times, and features may change.",
        ],
      },
      {
        heading: "Liability",
        paragraphs: [
          "To the extent the law allows, NovaPov is not liable for losses arising from your use of, or inability to use, the site. Nothing here limits rights you have under law that cannot be excluded.",
        ],
      },
      {
        heading: "Changes and contact",
        paragraphs: ["We may update these terms and will change the date above when we do. Questions: " + CONTACT_EMAIL + "."],
      },
    ],
  },
  {
    slug: "contact",
    title: "Contact",
    heading: "Get in touch.",
    intro: "We read every message. Use the form below, or email us.",
    sections: [
      {
        heading: "Email",
        paragraphs: [CONTACT_EMAIL],
      },
      {
        heading: "What to write to us about",
        items: [
          "Corrections: include the story link and what is wrong.",
          "News tips and press enquiries.",
          "Privacy requests: access, correction or deletion of your information.",
          "Anything else about NovaPov.",
        ],
      },
      {
        heading: "Elsewhere",
        paragraphs: ["Follow NovaPov on X (@NovaPovNP) and join our WhatsApp channel."],
      },
    ],
  },
];
