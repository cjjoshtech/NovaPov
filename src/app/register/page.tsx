import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard, NotConfigured } from "@/components/auth/AuthCard";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getUser } from "@/lib/auth/session";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Get started",
  robots: { index: false, follow: true },
};

// Depends on who is signed in, so it must never be pre-built or cached.
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  if (!getSupabaseConfig()) return <NotConfigured />;
  if (await getUser()) redirect("/account");

  return (
    <AuthCard
      title="Create your account"
      description="Get started with NovaPov. Create a free account to save stories and get alerts."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-fg underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
