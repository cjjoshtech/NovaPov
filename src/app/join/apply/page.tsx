import type { Metadata } from "next";
import Link from "next/link";
import { ApplyForm } from "@/components/join/ApplyForm";
import { JOIN_CATEGORIES } from "@/lib/join/roles";
import { firstParam } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Apply to join NovaPov", alternates: { canonical: "/join/apply" } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ApplyPage({ searchParams }: Props) {
  const q = await searchParams;
  const wanted = firstParam(q.category) ?? "";
  const category = JOIN_CATEGORIES.find((c) => c.id === wanted)?.id ?? JOIN_CATEGORIES[0].id;
  return (
    <div className="container-np py-14 md:py-20">
      <div className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent-bright">Join NovaPov</p>
        <h1 className="mt-3 text-h2 font-semibold text-fg text-balance">Apply to contribute</h1>
        <p className="mt-4 leading-7 text-fg-2">
          NovaPov is early-stage and has no guaranteed salary budget. Applying does not promise selection, pay, equity or ownership. <Link href="/join" className="text-accent-bright underline underline-offset-4">Read the details</Link>.
        </p>
        <ApplyForm initialCategory={category} initialRole="" />
      </div>
    </div>
  );
}
