import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { clientKey, rateLimit } from "@/lib/ratelimit";

const MAX_FILES = 3;
const MAX_EACH = 1_500_000;
const MAX_TOTAL = 4_000_000;

const schema = z.object({
  topic: z.enum(["story_error", "site_problem", "suggestion", "other"]),
  message: z.string().trim().min(10, "Please describe the problem in a few words.").max(3000),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email address.").max(200)]).default(""),
});

/** File type from the first bytes, never from the file name. */
function sniff(b: Uint8Array): { type: string; ext: string } | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { type: "image/png", ext: "png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { type: "image/webp", ext: "webp" };
  return null;
}

function cleanPath(value: unknown) {
  if (typeof value !== "string") return "";
  const v = value.trim().slice(0, 300);
  if (!v.startsWith("/") || v.startsWith("//")) return "";
  return v.replace(/[^A-Za-z0-9/_\-.?=&%]/g, "");
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "We could not read your report. Please try again." }, { status: 400 });
  }
  // Hidden field only bots fill in: pretend it worked.
  if (form.get("website")) return NextResponse.json({ ok: true });

  if (!rateLimit(`report:${clientKey(request)}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ ok: false, message: "You have sent several reports. Please try again later." }, { status: 429 });
  }

  const parsed = schema.safeParse({ topic: form.get("topic"), message: form.get("message"), email: form.get("email") ?? "" });
  if (!parsed.success) {
    const first = Object.values(z.flattenError(parsed.error).fieldErrors).flat()[0] ?? "Please check the form.";
    return NextResponse.json({ ok: false, message: first }, { status: 400 });
  }

  const files = form.getAll("images").filter((f): f is File => typeof f !== "string" && f.size > 0);
  if (files.length > MAX_FILES) return NextResponse.json({ ok: false, message: "Please attach no more than 3 images." }, { status: 400 });
  if (files.reduce((n, f) => n + f.size, 0) > MAX_TOTAL || files.some((f) => f.size > MAX_EACH)) {
    return NextResponse.json({ ok: false, message: "The images are too large. Please use smaller screenshots." }, { status: 400 });
  }

  const id = randomUUID();
  const supabase = await createClient();
  const paths: string[] = [];
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const kind = sniff(bytes);
    if (!kind) return NextResponse.json({ ok: false, message: "Only PNG, JPG or WebP images can be attached." }, { status: 400 });
    const path = `${id}/${randomBytes(8).toString("hex")}.${kind.ext}`;
    const { error } = await supabase.storage.from("problem-reports").upload(path, bytes, { contentType: kind.type, upsert: false });
    if (error) return NextResponse.json({ ok: false, message: "We could not upload an image. Please try again." }, { status: 500 });
    paths.push(path);
  }

  const { error } = await supabase.from("problem_reports").insert({
    id,
    topic: parsed.data.topic,
    message: parsed.data.message,
    email: parsed.data.email,
    page_path: cleanPath(form.get("from")),
    images: paths,
  });
  if (error) return NextResponse.json({ ok: false, message: "We could not send your report. Please try again in a moment." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
