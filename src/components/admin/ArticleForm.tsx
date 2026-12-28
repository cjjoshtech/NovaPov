"use client";

import Link from "next/link";
import { StoryMediaField } from "@/components/admin/StoryMediaField";
import { useActionState, useEffect, useRef, useState } from "react";
import { saveArticle } from "@/lib/admin/actions";
import { FormField } from "@/components/auth/FormField";
import { FormMessage } from "@/components/auth/FormMessage";
import { CoverImageField } from "@/components/admin/CoverImageField";
import { BodyTools } from "@/components/admin/BodyTools";
import { GalleryField } from "@/components/admin/GalleryField";
import { SelectField, TextAreaField } from "@/components/admin/Fields";
import { AUTHOR_ROLES } from "@/lib/site";
import { ARTICLE_STATUS_LABELS, type ArticleStatus, type Category } from "@/lib/news/types";
import { MAX_WORDS, countWords, type ArticleFormValues } from "@/lib/admin/article-defaults";

type TagEntity = { id: string; name: string; kind: "company" | "person" | "topic" };

export function ArticleForm({ initial, categories, entities = [], taggedEntityIds = [] }: { initial: ArticleFormValues; categories: Category[]; entities?: TagEntity[]; taggedEntityIds?: string[] }) {
  const [extraIds, setExtraIds] = useState<string[]>(initial.extraCategoryIds ?? []);
  const [tagFilter, setTagFilter] = useState("");
  const [state, action, pending] = useActionState(saveArticle, undefined);
  const v = (key: keyof ArticleFormValues) => {
    const fromState = state?.values?.[key];
    if (typeof fromState === "string") return fromState;
    const init = initial[key];
    return typeof init === "string" ? init : "";
  };
  const e = (key: string) => state?.fieldErrors?.[key]?.[0];

  const [picked, setPicked] = useState<ArticleStatus | null>(null);
  const status = picked ?? (state?.values?.status as ArticleStatus | undefined) ?? initial.status;
  const tzRef = useRef<HTMLInputElement>(null);
  const [words, setWords] = useState(() => countWords(v("body")));
  const formRef = useRef<HTMLFormElement>(null);
  const [chk, setChk] = useState({ title: "", summary: "", category: "", words: 0, cover: "", alt: "", sources: "" });
  const read = () => {
    const f = formRef.current;
    if (!f) return;
    const g = (n: string) => String((f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "");
    setChk({ title: g("title"), summary: g("summary"), category: g("categoryId"), words: countWords(g("body")), cover: g("coverImageUrl"), alt: g("coverImageAlt"), sources: g("sources") });
  };
  useEffect(() => {
    const t = window.setTimeout(read, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const checks: [string, boolean][] = [
    ["Headline (at least 10 characters)", chk.title.trim().length >= 10],
    ["Summary written", chk.summary.trim().length > 0],
    ["Category chosen", chk.category !== ""],
    ["Story text (at least 80 words)", chk.words >= 80],
    ["Cover image with a short description", chk.cover.trim() !== "" && chk.alt.trim() !== ""],
  ];
  const done = checks.filter((c) => c[1]).length;
  const noun = initial.kind === "article" ? "article" : initial.kind === "explainer" ? "explainer" : "story";

  // Time zone is only known in the browser; write it straight to the hidden field.
  useEffect(() => {
    if (tzRef.current) tzRef.current.value = String(new Date().getTimezoneOffset());
  }, []);

  // Publishing and scheduling are separate human actions in the Review Queue, so they are not choices here.
  const isLive = initial.status === "published";
  const statusOptions = (Object.keys(ARTICLE_STATUS_LABELS) as ArticleStatus[]).filter((key) => {
    if (isLive) return key === "published";
    return key === "draft" || key === "in_review" || (key === "archived" && initial.isAdmin);
  });

  return (
    <form ref={formRef} onInput={read} onChange={read} action={action} noValidate className="space-y-6">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <input ref={tzRef} type="hidden" name="tzOffset" defaultValue="0" />
      <input type="hidden" name="kind" value={initial.kind} />

      <FormField label="Headline" name="title" maxLength={200} defaultValue={v("title")} error={e("title")} />
      <FormField
        label="Web address"
        name="slug"
        required={false}
        maxLength={80}
        defaultValue={v("slug")}
        error={e("slug")}
        hint="Leave blank to create it from the headline. Letters, numbers and dashes only."
      />
      <div className="grid gap-6 rounded-2xl border border-line bg-bg-2 p-4 md:grid-cols-2 md:p-5">
        <FormField label="Author name" name="authorName" required={false} maxLength={80} defaultValue={v("authorName")} error={e("authorName")}
          hint="Type your own name. Shown as the byline." />
        <SelectField label="Author role" name="authorRole" required={false} defaultValue={v("authorRole")} error={e("authorRole")}>
          <option value="">Choose a role…</option>
          {AUTHOR_ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </SelectField>
      </div>
      <TextAreaField label="Summary" name="summary" rows={3} maxLength={500} required={false} defaultValue={v("summary")} error={e("summary")}
        hint="One or two plain sentences shown on cards and in search. Required to publish." />
      <SelectField label="Category" name="categoryId" required={false} defaultValue={v("categoryId")} error={e("categoryId")}>
        <option value="">Choose a category…</option>
        {categories.filter((c) => !c.parent_id).map((main) => (
          <optgroup key={main.id} label={main.name}>
            <option value={main.id}>{main.name} (general)</option>
            {categories.filter((c) => c.parent_id === main.id).map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </optgroup>
        ))}
      </SelectField>

      <fieldset className="rounded-2xl border border-line p-4">
        <legend className="px-2 text-sm font-medium text-fg">Also show in (optional)</legend>
        <p className="text-xs text-fg-2">Tick more categories, such as a Big Tech company, so the story appears in each of them.</p>
        <details className="group relative mt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl border border-line bg-card px-4 text-sm font-medium text-fg">
            {extraIds.length === 0 ? "Choose categories" : `${extraIds.length} selected`}
            <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
          </summary>
          <ul className="mt-2 max-h-72 overflow-y-auto rounded-xl border border-line bg-bg-2 p-1 shadow-lg">
            {categories.map((c) => (
              <li key={c.id}>
                <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-fg hover:bg-elevated/60">
                  <input type="checkbox" name="extraCategoryIds" value={c.id} checked={extraIds.includes(c.id)} onChange={(ev) => setExtraIds((p) => (ev.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)))} className="h-5 w-5 accent-purple-600" />
                  {c.parent_id ? "— " : ""}{c.name}
                </label>
              </li>
            ))}
          </ul>
        </details>
      </fieldset>

      <fieldset className="rounded-2xl border border-line p-4">
        <legend className="px-2 text-sm font-medium text-fg">Companies and people in this story (optional)</legend>
        <p className="text-xs text-fg-2">Tick who the story is about, for example Apple or Elon Musk. A ticked company also puts the story under that company in Big Tech. Not listed? <Link href="/admin/entities" className="text-accent-bright underline underline-offset-4">Add a company or person</Link> (save this story first).</p>
        <input type="hidden" name="entitiesPresent" value="1" />
        <input type="search" value={tagFilter} onChange={(ev) => setTagFilter(ev.target.value)} placeholder="Search companies and people" className="mt-3 w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-fg" />
        {(["company", "person"] as const).map((k) => {
          const list = entities.filter((x) => x.kind === k);
          if (list.length === 0) return null;
          return (
            <div key={k} className="mt-3">
              <p className="text-xs font-medium uppercase tracking-wide text-fg-2">{k === "company" ? "Companies" : "People"}</p>
              <div className="mt-1 grid max-h-56 gap-x-4 gap-y-1 overflow-y-auto sm:grid-cols-2">
                {list.map((x) => (
                  <label key={x.id} hidden={tagFilter.trim() !== "" && !x.name.toLowerCase().includes(tagFilter.trim().toLowerCase())} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-fg">
                    <input type="checkbox" name="entityIds" value={x.id} defaultChecked={taggedEntityIds.includes(x.id)} className="h-5 w-5 accent-purple-600" />
                    {x.name}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
        {entities.filter((x) => x.kind === "person").length === 0 ? <p className="mt-3 text-sm text-fg-2">No people added yet.</p> : null}
      </fieldset>

      <BodyTools imageCount={Math.max(initial.images?.length ?? 0, 1)} />
      <TextAreaField label={initial.kind === "article" ? "Article" : initial.kind === "explainer" ? "Explainer" : "Story"} name="body" rows={18} required={false} defaultValue={v("body")} error={e("body")} onTextChange={(t) => setWords(countWords(t))}
        hint={<><strong className={words > MAX_WORDS ? "text-red-300" : "text-fg"}>{words.toLocaleString()} / {MAX_WORDS.toLocaleString()} words.</strong> Blank line starts a new paragraph. <code>## Heading</code>, <code>++larger++</code>, <code>- list item</code>, <code>&gt; quote</code>, <code>**bold**</code>, <code>*italic*</code>, <code>[text](https://link)</code>.</>} />

      <CoverImageField initialUrl={v("coverImageUrl")} initialAlt={v("coverImageAlt")} initialCredit={v("coverImageCredit")} initialCreditUrl={v("coverImageCreditUrl")} urlError={e("coverImageUrl")} altError={e("coverImageAlt")} />

      <GalleryField initial={initial.images} error={e("images")} />

      <StoryMediaField initialVideo={initial.videoUrl} initialAudio={initial.audioUrl} />

      <input type="hidden" name="sources" value={v("sources")} />
      <input type="hidden" name="correctionNote" value={v("correctionNote")} />

      <div className="grid gap-6 rounded-2xl border border-line bg-bg-2 p-4 md:p-5">
        <SelectField label="Status" name="status" defaultValue={initial.status} onChange={(event) => setPicked(event.target.value as ArticleStatus)} error={e("status")}
          hint={isLive ? "This story is live. Saving creates a new revision; it replaces the live text only after a human approves and publishes it in the Review Queue." : "Save as Draft, or choose In review to send it to the Review Queue. Only an authorised human can approve and publish."}>
          {statusOptions.map((key) => (
            <option key={key} value={key}>{ARTICLE_STATUS_LABELS[key]}</option>
          ))}
        </SelectField>
        <label className="flex min-h-11 items-center gap-3 text-sm text-fg">
          <input type="checkbox" name="commentsEnabled" defaultChecked={initial.commentsEnabled} className="h-5 w-5 accent-purple-600" />
          Allow comments (signed-in readers only)
        </label>
        {initial.isAdmin ? (
          <>
            <label className="flex min-h-11 items-center gap-3 text-sm text-fg">
              <input type="checkbox" name="isBreaking" defaultChecked={initial.isBreaking} className="h-5 w-5 accent-red-600" />
              Breaking news (badge + home banner)
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm text-fg">
              <input type="checkbox" name="isFeatured" defaultChecked={initial.isFeatured} className="h-5 w-5 accent-purple-600" />
              Featured story
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm text-fg">
              <input type="checkbox" name="showInBell" defaultChecked={initial.showInBell} className="h-5 w-5 accent-purple-600" />
              Show on the bell icon for 24 hours (after it is published)
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm text-fg">
              <input type="checkbox" name="sendToNewsletter" defaultChecked={initial.sendToNewsletter} className="h-5 w-5 accent-purple-600" />
              Send to newsletter (emails every subscriber when you publish it)
            </label>
            <TextAreaField label="Review note" name="reviewNote" rows={2} required={false} defaultValue={v("reviewNote")} error={e("reviewNote")}
              hint="Only staff see this. Used when sending a story back." />
          </>
        ) : null}
      </div>

      <section aria-label="Before you send" className="grid gap-5 rounded-2xl border border-line bg-card p-4 md:grid-cols-2 md:p-5">
        <div>
          <p className="text-sm font-semibold text-fg">Before you send · {done} of {checks.length}</p>
          <ul className="mt-3 space-y-2">
            {checks.map(([label, ok]) => (
              <li key={label} className="flex items-start gap-2 text-sm">
                <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${ok ? "bg-emerald-500/20 text-emerald-300" : "border border-line text-fg-2"}`}>{ok ? "✓" : ""}</span>
                <span className={ok ? "text-fg" : "text-fg-2"}>{label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-fg-2">This is a guide only. You can still save at any time.</p>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">Preview on a card</p>
          <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-bg">
            {chk.cover.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={chk.cover} alt="" className="aspect-video w-full object-cover" />
            ) : <div className="aspect-video w-full bg-gradient-to-br from-cyan-400/20 to-indigo-600/30" />}
            <div className="p-3">
              <p className="line-clamp-3 break-words font-semibold leading-snug text-fg">{chk.title.trim() || "Your headline"}</p>
              <p className="mt-1 line-clamp-2 break-words text-sm text-fg-2">{chk.summary.trim() || "Your summary shows here."}</p>
            </div>
          </div>
        </div>
      </section>

      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" name="intent" value={!isLive && status === "archived" ? "archived" : "draft"} disabled={pending} className="min-h-12 rounded-full border border-line px-6 text-sm font-medium text-fg disabled:opacity-60">
          {pending ? "Saving…" : isLive ? "Save as a new revision" : `Save ${noun}`}
        </button>
        {!isLive && status !== "archived" ? (
          <button type="submit" name="intent" value="in_review" disabled={pending} className="min-h-12 rounded-full bg-accent px-6 text-sm font-medium text-white hover:bg-accent-2 disabled:opacity-60">
            Submit for review
          </button>
        ) : null}
      </div>
      {initial.canPublishOwn ? (
        <div className="grid gap-3 rounded-2xl border border-line bg-bg-2 p-4">
          <p className="text-sm text-fg-2"><strong className="text-fg">You are the owner.</strong> Your own stories do not need review. Publish now, or pick a time and schedule it.</p>
          <div className="flex flex-wrap items-end gap-3">
            <button type="submit" name="intent" value="publish" disabled={pending} className="min-h-12 rounded-full bg-accent px-6 text-sm font-medium text-white hover:bg-accent-2 disabled:opacity-60">Publish now</button>
            <input type="datetime-local" name="scheduledFor" aria-label="Schedule for" className="min-h-12 rounded-full border border-line bg-bg px-4 text-sm text-fg" />
            <button type="submit" name="intent" value="schedule" disabled={pending} className="min-h-12 rounded-full border border-line px-6 text-sm font-medium text-fg disabled:opacity-60">Schedule</button>
          </div>
        </div>
      ) : null}
    </form>
  );
}
