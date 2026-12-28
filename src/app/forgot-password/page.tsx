import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, NotConfigured } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: true },
};

// Depends on who is signed in, so it must never be pre-built or cached.
export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  if (!getSupabaseConfig()) return <NotConfigured />;

  return (
    <AuthCard
      title="Reset your password"
      description="Enter your email address and we'll send you a link to choose a new password."
      footer={
        <Link href="/login" className="text-fg underline underline-offset-4">
          Back to log in
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
