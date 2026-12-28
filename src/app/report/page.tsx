import type { Metadata } from "next";
import Link from "next/link";
import { ReportForm } from "@/components/report/ReportForm";
import { firstParam } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Report a problem", alternates: { canonical: "/report" }, robots: { index: false, follow: true } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ReportPage({ searchParams }: Props) {
  const q = await searchParams;
  const raw = (firstParam(q.from) ?? "").trim().slice(0, 300);
  const from = raw.startsWith("/") && !raw.startsWith("//") ? raw.replace(/[^A-Za-z0-9/_\-.?=&%]/g, "") : "";
  return (
    <div className="container-np py-14 md:py-20">
      <div className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent-bright">Report a problem</p>
        <h1 className="mt-3 text-h2 font-semibold text-fg text-balance">Tell us what went wrong.</h1>
        <p className="mt-4 leading-7 text-fg-2">
          Found a mistake in a story, or something that is not working? Tell us here. You can attach a screenshot. Reports are read by the NovaPov team, and we keep them for about 6 months. Corrections we make are listed on our <Link href="/corrections" className="text-accent-bright underline underline-offset-4">Corrections page</Link>.
        </p>
        <ReportForm from={from} />
      </div>
    </div>
  );
}
