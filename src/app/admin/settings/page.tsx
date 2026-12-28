import type { Metadata } from "next";
import { saveTextSize, saveListen, saveNavSize } from "@/lib/admin/settings-actions";
import { requireAdmin } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { getSizeSettings, getListenEnabled, getNavSize, type Size } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const GROUPS: { which: "headline" | "body" | "caption"; title: string; blurb: string; options: { value: Size; label: string; note: string }[] }[] = [
  {
    which: "headline",
    title: "Headline size",
    blurb: "How big news headlines look for every reader.",
    options: [
      { value: "normal", label: "Normal", note: "Standard headline size." },
      { value: "large", label: "Large (recommended)", note: "Bigger and bolder. Easier to read." },
      { value: "xlarge", label: "Extra large", note: "The biggest and boldest headlines." },
    ],
  },
  {
    which: "body",
    title: "Story text size",
    blurb: "How big the main text of a story or article looks.",
    options: [
      { value: "normal", label: "Normal", note: "Standard reading size." },
      { value: "large", label: "Large", note: "Bigger text, easier on the eyes." },
      { value: "xlarge", label: "Extra large", note: "The biggest story text." },
    ],
  },
  {
    which: "caption",
    title: "Image caption size",
    blurb: "How big the captions under the story images look.",
    options: [
      { value: "normal", label: "Normal", note: "Standard caption size." },
      { value: "large", label: "Large", note: "Bigger captions." },
      { value: "xlarge", label: "Extra large", note: "The biggest captions." },
    ],
  },
];

export default async function SettingsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const current = await getSizeSettings();
  const listenOn = await getListenEnabled();
  const navSize = await getNavSize();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Settings</h1>
      {firstParam(params.saved) === "1" ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Saved.</p> : null}
      {GROUPS.map((g) => (
        <section key={g.which} className="mt-10">
          <h2 className="text-lg font-semibold text-fg">{g.title}</h2>
          <p className="mt-2 text-sm text-fg-2">{g.blurb}</p>
          <form action={saveTextSize} className="mt-5 space-y-3">
            <input type="hidden" name="which" value={g.which} />
            {g.options.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-card p-4">
                <input type="radio" name="size" value={o.value} defaultChecked={current[g.which] === o.value} className="mt-1 h-5 w-5 accent-purple-600" />
                <span>
                  <span className="block font-medium text-fg">{o.label}</span>
                  <span className="block text-sm text-fg-2">{o.note}</span>
                </span>
              </label>
            ))}
            <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2">Save {g.title.toLowerCase()}</button>
          </form>
        </section>
      ))}
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-fg">Navigation bar text size</h2>
        <p className="mt-2 text-sm text-fg-2">How big the words in the top menu look (Home, News, Big Tech and the rest).</p>
        <form action={saveNavSize} className="mt-5 space-y-3">
          {([["small", "Small (recommended)", "Compact menu."], ["medium", "Medium", "A little bigger."], ["large", "Large", "The previous size."]] as const).map(([v, label, note]) => (
            <label key={v} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-card p-4">
              <input type="radio" name="size" value={v} defaultChecked={navSize === v} className="mt-1 h-5 w-5 accent-purple-600" />
              <span>
                <span className="block font-medium text-fg">{label}</span>
                <span className="block text-sm text-fg-2">{note}</span>
              </span>
            </label>
          ))}
          <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2">Save navigation size</button>
        </form>
      </section>
      <section className="mt-10">
        <h2 className="text-lg font-semibold text-fg">Listen button</h2>
        <p className="mt-2 text-sm text-fg-2">A play button above each story that reads it aloud. On by default.</p>
        <form action={saveListen} className="mt-5 space-y-3">
          {(["on", "off"] as const).map((v) => (
            <label key={v} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-card p-4">
              <input type="radio" name="listen" value={v} defaultChecked={(v === "on") === listenOn} className="mt-1 h-5 w-5 accent-purple-600" />
              <span className="font-medium text-fg">{v === "on" ? "On (recommended)" : "Off"}</span>
            </label>
          ))}
          <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2">Save listen button</button>
        </form>
      </section>
    </div>
  );
}
