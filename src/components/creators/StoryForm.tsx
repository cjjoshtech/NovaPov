"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveStory } from "@/lib/creators/panel-actions";
import { FormField } from "@/components/auth/FormField";
import { FormMessage } from "@/components/auth/FormMessage";
import { CoverImageField } from "@/components/admin/CoverImageField";
import { BodyTools } from "@/components/admin/BodyTools";
import { GalleryField, type GalleryImage } from "@/components/admin/GalleryField";
import { SelectField, TextAreaField } from "@/components/admin/Fields";
import { MAX_WORDS, countWords } from "@/lib/admin/article-defaults";

export type StoryValues = {
  id?: string;
  title: string;
  summary: string;
  body: string;
  categoryId: string;
  coverImageUrl: string;
  coverImageAlt: string;
  coverImageCredit: string;
  coverImageCreditUrl: string;
  extraCategoryIds: string[];
  images: GalleryImage[];
  sources: string;
  commentsEnabled: boolean;
};
type Cat = { id: string; name: string; parent_id: string | null };

function Btn({ value, primary, children }: { value: string; primary?: boolean; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="intent"
      value={value}
      disabled={pending}
      className={`min-h-12 rounded-full px-6 text-sm font-semibold disabled:opacity-60 ${primary ? "bg-gradient-to-r from-cyan-400 to-indigo-500 text-white shadow-[0_0_24px_-6px_rgba(0,217,255,.7)]" : "border border-line text-fg"}`}
    >
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function StoryForm({ story, categories, byline }: { story: StoryValues; categories: Cat[]; byline: string }) {
  const [state, action] = useActionState(saveStory, undefined);
  const [extraIds, setExtraIds] = useState<string[]>(story.extraCategoryIds);
  const v = (key: keyof StoryValues) => {
    const fromState = state?.values?.[key];
    if (typeof fromState === "string") return fromState;
    const init = story[key];
    return typeof init === "string" ? init : "";
  };
  const e = (key: string) => state?.fieldErrors?.[key]?.[0];
  const [words, setWords] = useState(() => countWords(v("body")));

  return (
    <form action={action} noValidate className="mt-6 space-y-6">
      {story.id ? <input type="hidden" name="id" value={story.id} /> : null}

      <FormField label="Headline" name="title" maxLength={200} defaultValue={v("title")} error={e("title")} />
      <p className="rounded-2xl border border-line bg-bg-2 p-4 text-sm text-fg-2">
        Byline: <strong className="text-fg">{byline}</strong> · Guest writer. Your name comes from your account.
      </p>
      <TextAreaField label="Summary" name="summary" rows={3} maxLength={500} required={false} defaultValue={v("summary")} error={e("summary")}
        hint="One or two plain sentences shown on cards and in search." />
      <SelectField label="Category" name="categoryId" required={false} defaultValue={v("categoryId")} error={e("categoryId")}>
        <option value="">Choose a category…</option>
        {categories.filter((c) => !c.parent_id).map((main) => (
          <optgroup key={main.id} label={main.name}>
            <option value={main.id}>{main.name} (general)</option>
            {categories.filter((c) => c.parent_id === main.id).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </optgroup>
        ))}
      </SelectField>

      <fieldset className="rounded-2xl border border-line p-4">
        <legend className="px-2 text-sm font-medium text-fg">Also show in (optional)</legend>
        <p className="text-xs text-fg-2">Tick more categories so the story appears in each of them.</p>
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

      <BodyTools imageCount={Math.max(story.images.length, 1)} />
      <TextAreaField label="Story" name="body" rows={18} required={false} defaultValue={v("body")} error={e("body")} onTextChange={(t) => setWords(countWords(t))}
        hint={<><strong className={words > MAX_WORDS ? "text-red-300" : "text-fg"}>{words.toLocaleString()} / {MAX_WORDS.toLocaleString()} words.</strong> Blank line starts a new paragraph. <code>## Heading</code>, <code>++larger++</code>, <code>- list item</code>, <code>&gt; quote</code>, <code>**bold**</code>, <code>*italic*</code>, <code>[text](https://link)</code>. At least 300 characters to send for review.</>} />

      <CoverImageField initialUrl={v("coverImageUrl")} initialAlt={v("coverImageAlt")} initialCredit={v("coverImageCredit")} initialCreditUrl={v("coverImageCreditUrl")} urlError={e("coverImageUrl")} altError={e("coverImageAlt")} />
      <GalleryField initial={story.images} error={e("images")} />

      <input type="hidden" name="sources" value={v("sources")} />

      <div className="grid gap-4 rounded-2xl border border-line bg-bg-2 p-4 md:p-5">
        <label className="flex min-h-11 items-center gap-3 text-sm text-fg">
          <input type="checkbox" name="commentsEnabled" defaultChecked={story.commentsEnabled} className="h-5 w-5 accent-purple-600" />
          Allow comments (signed-in readers only)
        </label>
        <p className="text-sm text-fg-2">Save as a draft, or send for review. Only the NovaPov team can approve and publish. They may also add companies, people and video when they review it.</p>
      </div>

      <FormMessage state={state} />
      <div className="flex flex-wrap gap-3">
        <Btn value="draft">Save draft</Btn>
        <Btn value="submit" primary>Send for review</Btn>
      </div>
    </form>
  );
}
