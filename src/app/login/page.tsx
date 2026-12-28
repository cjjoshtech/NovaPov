import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard, NotConfigured } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { getUser } from "@/lib/auth/session";
import { firstParam, safeNext } from "@/lib/auth/redirect";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false, follow: true },
};

// Depends on who is signed in, so it must never be pre-built or cached.
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LoginPage({ searchParams }: Props) {
  if (!getSupabaseConfig()) return <NotConfigured />;

  const params = await searchParams;
  const next = firstParam(params.next);
  if (await getUser()) redirect(safeNext(next));

  const linkProblem = firstParam(params.error) === "link";

  return (
    <AuthCard
      title="Log in"
      description="Welcome back to NovaPov."
      footer={
        <>
          New to NovaPov?{" "}
          <Link href="/register" className="text-fg underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      {linkProblem ? (
        <p role="alert" className="mb-5 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm leading-6 text-fg">
          That link is invalid or has expired, or it was opened in a different browser. Log in below, or{" "}
          <Link href="/forgot-password" className="underline underline-offset-4">
            request a new reset link
          </Link>
          .
        </p>
      ) : null}
      <LoginForm next={next ? safeNext(next) : undefined} />
    </AuthCard>
  );
}
