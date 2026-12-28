"use client";

import { useState } from "react";
import { saveLinkPage } from "@/lib/links/actions";
import { BUTTON_ICONS, SOCIAL_KINDS, type LinkConfig, type LinkItem } from "@/lib/links/config";
import { ICON_LABELS } from "@/components/links/LinkIcon";
import { LinkPageView } from "@/components/links/LinkPageView";

const field = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-fg";
const btn = "inline-flex min-h-10 items-center justify-center rounded-full border border-line px-4 text-sm text-fg disabled:opacity-40";
const COLORS: [keyof LinkConfig, string][] = [
  ["gradFrom", "Top colour"], ["gradTo", "Fade-to colour"], ["pageBg", "Page background"], ["textColor", "Text"],
  ["btnBorder", "Button border"], ["btnFill", "Button fill"], ["btnText", "Button text"],
];
const newId = () => Math.random().toString(36).slice(2, 8);

export function LinksEditor({ initial }: { initial: LinkConfig }) {
  const [c, setC] = useState<LinkConfig>(initial);
  const set = <K extends keyof LinkConfig>(k: K, v: LinkConfig[K]) => setC((cur) => ({ ...cur, [k]: v }));
  const setItem = (i: number, patch: Partial<LinkItem>) => setC((cur) => ({ ...cur, items: cur.items.map((it, n) => (n === i ? { ...it, ...patch } : it)) }));
  const move = (i: number, d: number) =>
    setC((cur) => {
      const j = i + d;
      if (j < 0 || j >= cur.items.length) return cur;
      const items = [...cur.items];
      [items[i], items[j]] = [items[j], items[i]];
      return { ...cur, items };
    });
  const add = (type: "link" | "heading") =>
    setC((cur) => ({ ...cur, items: [...cur.items, { id: newId(), type, label: type === "heading" ? "New section" : "New link", url: type === "link" ? "https://" : "", icon: "link", imageUrl: "", on: true }] }));

  return (
    <form action={saveLinkPage} className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <input type="hidden" name="config" value={JSON.stringify(c)} />
      <div className="grid min-w-0 gap-6">
        <fieldset className="grid gap-3 rounded-2xl border border-line bg-card p-4">
          <legend className="px-2 text-sm font-medium text-fg">Header</legend>
          <label className="text-sm font-medium text-fg">Name<input className={field} maxLength={60} value={c.title} onChange={(e) => set("title", e.target.value)} /></label>
          <label className="text-sm font-medium text-fg">Short line under the name<input className={field} maxLength={200} value={c.bio} onChange={(e) => set("bio", e.target.value)} /></label>
          <label className="text-sm font-medium text-fg">Logo address <span className="font-normal text-fg-2">(keep /logo.svg for the NovaPov logo)</span><input className={field} value={c.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} /></label>
        </fieldset>

        <fieldset className="grid gap-3 rounded-2xl border border-line bg-card p-4">
          <legend className="px-2 text-sm font-medium text-fg">Colours</legend>
          <div className="grid grid-cols-2 gap-3">
            {COLORS.map(([k, label]) => (
              <label key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-sm text-fg">
                {label}
                <input type="color" value={String(c[k])} onChange={(e) => set(k, e.target.value as never)} className="h-9 w-12 cursor-pointer rounded border border-line bg-transparent" />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="grid gap-3 rounded-2xl border border-line bg-card p-4">
          <legend className="px-2 text-sm font-medium text-fg">Social icons</legend>
          <p className="text-sm text-fg-2">Paste the full address of each account, then switch it on. Icons with no address stay hidden.</p>
          {SOCIAL_KINDS.map((kind, i) => {
            const s = c.socials[i];
            return (
              <div key={kind} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-2">
                <span className="text-sm text-fg">{ICON_LABELS[kind]}</span>
                <input className={field.replace("mt-1 ", "")} inputMode="url" placeholder="https://" value={s.url} onChange={(e) => set("socials", c.socials.map((x, n) => (n === i ? { ...x, url: e.target.value, on: e.target.value ? true : false } : x)))} />
                <label className="inline-flex items-center gap-1.5 text-xs text-fg-2"><input type="checkbox" checked={s.on} onChange={(e) => set("socials", c.socials.map((x, n) => (n === i ? { ...x, on: e.target.checked } : x)))} className="h-5 w-5" />On</label>
              </div>
            );
          })}
        </fieldset>

        <fieldset className="grid gap-4 rounded-2xl border border-line bg-card p-4">
          <legend className="px-2 text-sm font-medium text-fg">Links and sections ({c.items.length})</legend>
          <ol className="grid gap-3">
            {c.items.map((it, i) => (
              <li key={it.id} className="grid gap-2 rounded-2xl border border-line bg-bg-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-fg-2">{it.type === "heading" ? "Section title" : "Link"} {i + 1}</span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-fg-2"><input type="checkbox" checked={it.on} onChange={(e) => setItem(i, { on: e.target.checked })} className="h-5 w-5" />Show</label>
                </div>
                <label className="text-sm font-medium text-fg">{it.type === "heading" ? "Title" : "Button text"}<input className={field} maxLength={80} value={it.label} onChange={(e) => setItem(i, { label: e.target.value })} /></label>
                {it.type === "link" ? (
                  <>
                    <label className="text-sm font-medium text-fg">Address <span className="font-normal text-fg-2">(https://… or a page like /news)</span><input className={field} inputMode="url" value={it.url} onChange={(e) => setItem(i, { url: e.target.value })} /></label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-sm font-medium text-fg">Icon
                        <select className={field} value={it.icon} onChange={(e) => setItem(i, { icon: e.target.value })}>
                          {BUTTON_ICONS.map((n) => <option key={n} value={n}>{ICON_LABELS[n]}</option>)}
                        </select>
                      </label>
                      <label className="text-sm font-medium text-fg">Small image address <span className="font-normal text-fg-2">(optional)</span><input className={field} inputMode="url" value={it.imageUrl} onChange={(e) => setItem(i, { imageUrl: e.target.value })} /></label>
                    </div>
                  </>
                ) : null}
                <div className="flex flex-wrap gap-2 border-t border-line pt-2">
                  <button type="button" className={btn} disabled={i === 0} onClick={() => move(i, -1)}>↑ Up</button>
                  <button type="button" className={btn} disabled={i === c.items.length - 1} onClick={() => move(i, 1)}>↓ Down</button>
                  <button type="button" className={`${btn} ml-auto border-red-400/40 text-red-300`} onClick={() => set("items", c.items.filter((_, n) => n !== i))}>Remove</button>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => add("link")}>+ Add link</button>
            <button type="button" className={btn} onClick={() => add("heading")}>+ Add section</button>
          </div>
        </fieldset>

        <div className="sticky bottom-24 z-10">
          <button className="min-h-12 w-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-8 text-base font-semibold text-white shadow-lg md:w-auto">Save and publish</button>
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Live preview">
        <p className="mb-2 text-sm font-medium text-fg">Live preview</p>
        <div className="mx-auto h-[38rem] w-full max-w-[22rem] overflow-y-auto rounded-[2rem] border-4 border-line bg-white">
          <LinkPageView config={c} preview />
        </div>
      </aside>
    </form>
  );
}
