import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard, NotConfigured } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { getUser } from "@/lib/auth/session";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { cookies } from "next/headers";
import { RECOVERY_COOKIE } from "@/shim/session-cookie";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: true },
};

// Depends on who is signed in, so it must never be pre-built or cached.
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  if (!getSupabaseConfig()) return <NotConfigured />;
  // The reset link signs the person in; without that session there is nothing to reset.
  if (!(await getUser()) && !(await cookies()).get(RECOVERY_COOKIE)?.value) redirect("/login?error=link");

  return (
    <AuthCard title="Choose a new password" description="Pick a password you don't use anywhere else.">
      <ResetPasswordForm />
    </AuthCard>
  );
}
