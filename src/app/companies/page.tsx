import type { Metadata } from "next";
import Link from "next/link";
import { getEntities } from "@/lib/entities/queries";
import { Logo } from "@/components/entities/Logo";

export const metadata: Metadata = { title: "Companies", description: "Profiles, connections and the latest stories about Companies on NovaPov." };
export const revalidate = 60;

export default async function Page() {
  const items = await getEntities("company");
  return (
    <section className="container-np py-12 md:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Companies</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Who they are, who they are connected to, and the latest stories.</p>
      {items.length === 0 ? <p className="mt-10 text-fg-2">Nothing here yet.</p> : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((e) => (
            <li key={e.id}><Link href={`/companies/${e.slug}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 hover:border-fg-2/50"><Logo entity={e} size={44} /><span className="min-w-0"><span className="block font-semibold text-fg">{e.name}</span>{e.tagline ? <span className="mt-1 block text-sm text-fg-2">{e.tagline}</span> : null}</span></Link></li>
          ))}
        </ul>
      )}
    </section>
  );
}
