"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth/session";
import type { FormState } from "@/lib/auth/state";

const schema = z.object({
  full_name: z.string().trim().min(1, "Please enter your name.").max(100),
  bio: z.string().trim().min(10, "Write a short bio (at least 10 characters).").max(400),
  topics: z.string().trim().max(300).default(""),
  samples: z.string().trim().max(2000).default(""),
  why: z.string().trim().min(10, "Tell us why you want to write for NovaPov.").max(3000),
});

export async function submitCreatorApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) raw[k] = v;
  if (raw.website) return { status: "success", message: "Thank you. Your application has been received." };

  const user = await getUser();
  if (!user) return { status: "error", message: "Please sign in first, then apply.", values: raw };
  if (raw.terms !== "on") return { status: "error", message: "Please tick the confirmation at the bottom of the form.", values: raw };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("creator_applications").insert({ user_id: user.id, ...parsed.data });
    if (error) {
      const dup = error.code === "23505";
      return { status: "error", message: dup ? "You have already applied. We will let you know." : "We couldn't send your application. Please try again in a moment.", values: raw };
    }
  } catch {
    return { status: "error", message: "We couldn't send your application. Please try again in a moment.", values: raw };
  }
  revalidatePath("/creators/apply");
  return { status: "success", message: "Thank you. Your application has been received. The NovaPov team will review it and you will see the result on this page." };
}
