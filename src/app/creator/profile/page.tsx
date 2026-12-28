import Link from "next/link";
import { requireCreator } from "@/lib/creators/guard";
import { saveProfile } from "@/lib/creators/panel-actions";
import { firstParam } from "@/lib/auth/redirect";
import { SOCIAL_FIELDS } from "@/components/creators/SocialLinks";

export const metadata = { title: "Profile" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const input = "mt-1 w-full rounded-2xl border border-line bg-bg px-5 py-3 text-base text-fg";
const card = "rounded-3xl border border-line bg-card p-5 md:p-6";

export default async function CreatorProfilePage({ searchParams }: Props) {
  const { creator } = await requireCreator();
  const q = await searchParams;
  const socials = creator.socials ?? {};
  return (
    <div>
      <h1 className="text-2xl font-semibold text-fg md:text-3xl">Profile &amp; links</h1>
      <p className="mt-1 text-fg-2">This is what readers see on your public page.</p>
      {firstParam(q.saved) ? <p role="status" className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-fg">Saved.</p> : null}
      <form action={saveProfile} className="mt-6 space-y-5">
        <section className={card}>
          <h2 className="text-lg font-semibold text-fg">About you</h2>
          <div className="mt-4 space-y-4">
            <label className="block text-sm font-medium text-fg">Headline
              <input name="headline" maxLength={80} defaultValue={creator.headline ?? ""} placeholder="e.g. Tech reporter covering Africa" className={input} />
            </label>
            <label className="block text-sm font-medium text-fg">Location
              <input name="location" maxLength={60} defaultValue={creator.location ?? ""} placeholder="e.g. Lagos, Nigeria" className={input} />
            </label>
            <label className="block text-sm font-medium text-fg">Bio
              <textarea name="bio" rows={4} maxLength={400} defaultValue={creator.bio ?? ""} className={input} />
            </label>
          </div>
        </section>
        <section className={card}>
          <h2 className="text-lg font-semibold text-fg">Your links</h2>
          <p className="mt-1 text-sm text-fg-2">Add only the ones you use. Paste the full link to your page.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {SOCIAL_FIELDS.map((f) => (
              <label key={f.key} className="block text-sm font-medium text-fg">{f.label}
                <input name={`social_${f.key}`} inputMode="url" autoComplete="off" maxLength={200} defaultValue={socials[f.key] ?? ""} placeholder="https://" className={input} />
              </label>
            ))}
          </div>
        </section>
        <button type="submit" className="min-h-12 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-8 text-sm font-semibold text-white">Save profile</button>
      </form>
      <p className="mt-6 text-sm text-fg-2">Your name and photo come from your account. Change them on your <Link href="/account" className="text-accent-bright underline underline-offset-4">account page</Link>.</p>
    </div>
  );
}
