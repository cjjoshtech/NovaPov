"use server";

import { cookies, headers } from "next/headers";
import { RECOVERY_COOKIE } from "@/shim/session-cookie";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getUser } from "@/lib/auth/session";
import { originFromHeaders, safeNext } from "@/lib/auth/redirect";
import {
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/auth/schemas";
import type { FormState } from "@/lib/auth/state";
import { SITE_URL } from "@/lib/site";
import { startNewsletterSubscription } from "@/lib/newsletter/subscribe";

const UNAVAILABLE: FormState = {
  status: "error",
  message: "Accounts are not available yet. Please check back soon.",
};

const GENERIC_ERROR = "Something went wrong on our side. Please try again in a moment.";
const RATE_LIMITED = "Too many attempts. Please wait a few minutes and try again.";

const RATE_LIMIT_CODES = new Set(["over_email_send_rate_limit", "over_request_rate_limit", "over_sms_send_rate_limit"]);

/** Reads the visible text fields of a form (never trusts types from the client). */
function readForm(formData: FormData) {
  const data: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION")) data[key] = value;
  }
  return data;
}

function validationError(error: z.ZodError, values?: Record<string, string>): FormState {
  return {
    status: "error",
    message: "Please fix the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors,
    values,
  };
}

/** Where email links should send people back to. */
async function getOrigin() {
  if (SITE_URL) return SITE_URL;
  return originFromHeaders(await headers(), "http://localhost:3000");
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!getSupabaseConfig()) return UNAVAILABLE;

  const raw = readForm(formData);
  const values = { email: raw.email ?? "", displayName: raw.displayName ?? "" };
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error, values);

  const { email, password, displayName } = parsed.data;
  const origin = await getOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/account`,
      data: displayName ? { display_name: displayName } : {},
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return {
        status: "error",
        message: "Please choose a stronger password.",
        fieldErrors: { password: ["Choose a stronger password: avoid common or easily guessed ones."] },
        values,
      };
    }
    if (error.code && RATE_LIMIT_CODES.has(error.code)) {
      return { status: "error", message: RATE_LIMITED, values };
    }
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return {
        status: "error",
        message: "This email is already registered. Log in instead.",
        fieldErrors: { email: ["This email is already registered. Log in instead."] },
        values,
      };
    }
    return { status: "error", message: GENERIC_ERROR, values };
  }

  // Supabase returns a user with no identities when the address is already registered
  // (and email confirmation is on); treat that as "already registered" too.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return {
      status: "error",
      message: "This email is already registered. Log in instead.",
      fieldErrors: { email: ["This email is already registered. Log in instead."] },
      values,
    };
  }

  // Newsletter is opt-in: only when the box was ticked. A confirmation email is still sent first.
  if (raw.newsletter === "on") {
    await startNewsletterSubscription(email, origin).catch(() => null);
  }

  // Email confirmation switched off in Supabase: the user is already signed in.
  if (data.session) redirect("/account");

  return {
    status: "success",
    message: `We've sent a confirmation link to ${email}. Open it to finish creating your account.`,
  };
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!getSupabaseConfig()) return UNAVAILABLE;

  const raw = readForm(formData);
  const values = { email: raw.email ?? "" };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error, values);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        status: "error",
        message: "Confirm your email address first. Check your inbox for the link we sent.",
        values,
      };
    }
    if (error.code && RATE_LIMIT_CODES.has(error.code)) {
      return { status: "error", message: RATE_LIMITED, values };
    }
    if (error.code === "invalid_credentials") {
      return { status: "error", message: "Incorrect email or password.", values };
    }
    return { status: "error", message: GENERIC_ERROR, values };
  }

  redirect(safeNext(raw.next));
}

export async function signOut() {
  if (getSupabaseConfig()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!getSupabaseConfig()) return UNAVAILABLE;

  const raw = readForm(formData);
  const values = { email: raw.email ?? "" };
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error, values);

  const origin = await getOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  if (error?.code && RATE_LIMIT_CODES.has(error.code)) {
    return { status: "error", message: RATE_LIMITED, values };
  }

  // Same answer whether or not the account exists.
  return {
    status: "success",
    message: "If an account exists for that email address, we've sent a link to reset the password.",
  };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!getSupabaseConfig()) return UNAVAILABLE;

  const user = await getUser();
  // A password-reset link leaves a short-lived recovery cookie instead of a session.
  if (!user && !(await cookies()).get(RECOVERY_COOKIE)?.value) redirect("/forgot-password");

  const parsed = resetPasswordSchema.safeParse(readForm(formData));
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (error) {
    if (error.code === "same_password") {
      return {
        status: "error",
        message: "Choose a password you haven't used before.",
        fieldErrors: { password: ["Choose a different password from your current one."] },
      };
    }
    if (error.code === "weak_password") {
      return {
        status: "error",
        message: "Please choose a stronger password.",
        fieldErrors: { password: ["Choose a stronger password: avoid common or easily guessed ones."] },
      };
    }
    return { status: "error", message: GENERIC_ERROR };
  }

  redirect("/account?notice=password-updated");
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!getSupabaseConfig()) return UNAVAILABLE;

  const user = await getUser();
  if (!user) redirect("/login?next=%2Faccount");

  const raw = readForm(formData);
  const values = { displayName: raw.displayName ?? "" };
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error, values);

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", user.id);

  if (error) return { status: "error", message: "We couldn't save your changes. Please try again.", values };
  return { status: "success", message: "Saved.", values: { displayName: parsed.data.displayName } };
}
