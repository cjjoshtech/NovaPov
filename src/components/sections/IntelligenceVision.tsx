import { Badge } from "@/components/ui/Badge";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getSupabaseConfig } from "@/lib/supabase/config";

const connections = ["Topics", "Events", "People", "Companies", "Deeper context"] as const;

/**
 * Status is derived from what is actually switched on, so this section can
 * never claim accounts are live when they are not.
 */
function getStages(accountsLive: boolean) {
  return [
    {
      tone: "success" as const,
      label: "Now",
      title: "The foundation",
      items: [
        "NovaPov brand, positioning and this landing page",
        "The editorial principles NovaPov is being built around",
        ...(accountsLive
          ? [
              "Accounts: create an account, log in and manage your profile",
              "News reading with categories, search and saved stories",
              "A manual editorial workflow: stories are written and published by people",
            ]
          : []),
      ],
    },
    {
      tone: "info" as const,
      label: "In development",
      title: "The news experience",
      items: [
        ...(accountsLive
          ? ["A free newsletter", "Paid plans and deeper reading tools"]
          : [
              "Reading experience with categories and search",
              "Accounts, so you can get started",
              "A manual editorial workflow: content is created and reviewed by people, then published",
            ]),
      ],
    },
    {
      tone: "accent" as const,
      label: "Future direction",
      title: "Connected intelligence",
      items: [
        "Stories linked to topics, events, people and companies",
        "Deeper context beside each story",
        "AI-assisted editorial tools, with human editorial control",
      ],
    },
  ];
}

export function IntelligenceVision() {
  const stages = getStages(getSupabaseConfig() !== null);
  return (
    <section id="vision" aria-labelledby="vision-title" className="section-np border-t border-line bg-bg-2">
      <div className="container-np">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
          <div>
            <SectionHeading
              eyebrow="Intelligence vision"
              id="vision-title"
              title="More than headlines."
              description="NovaPov is designed to evolve from a news destination into a broader information-intelligence platform, where stories can connect with the topics, events, people and companies around them."
            />
            <p className="mt-5 max-w-xl text-base leading-7 text-fg-2">
              This is the direction NovaPov is built toward. It is not live today, and the section
              below separates what exists now from what is still to come.
            </p>
          </div>

          {/* Concept diagram: dashed outlines signal "not live yet". */}
          <figure className="mx-auto w-full max-w-md lg:max-w-none">
            <div
              role="img"
              aria-label="Concept diagram: a single story at the centre, eventually connected to topics, events, people, companies and deeper context. This is a future direction, not a current feature."
              className="rounded-2xl border border-line bg-bg p-5 md:p-8"
            >
              <div aria-hidden="true" className="flex flex-col items-center">
                <div className="w-full max-w-xs rounded-xl border border-accent/50 bg-card px-5 py-4 text-center">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent-bright">
                    A story
                  </p>
                  <p className="mt-1 text-sm text-fg-2">Today, the starting point</p>
                </div>
                <div className="h-8 w-px border-l border-dashed border-fg-2/50" />
                <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
                  {connections.map((name) => (
                    <div
                      key={name}
                      className="flex min-h-16 items-center justify-center rounded-xl border border-dashed border-fg-2/40 px-3 py-3 text-center text-sm font-medium text-fg"
                    >
                      {name}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <figcaption className="mt-3 text-sm leading-6 text-fg-2">
              Concept only. Dashed outlines mark connections that are planned, not available.
            </figcaption>
          </figure>
        </div>

        <h3 className="sr-only">Current status and roadmap</h3>
        <ol className="mt-14 grid gap-4 md:mt-20 lg:grid-cols-3">
          {stages.map((stage) => (
            <li key={stage.label} className="rounded-card border border-line bg-card p-6 md:p-7">
              <Badge tone={stage.tone}>{stage.label}</Badge>
              <p className="mt-5 text-xl font-semibold text-fg">{stage.title}</p>
              <ul className="mt-4 space-y-3">
                {stage.items.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-6 text-fg-2 md:text-base md:leading-7">
                    <span aria-hidden="true" className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-fg-2" />
                    {item}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
