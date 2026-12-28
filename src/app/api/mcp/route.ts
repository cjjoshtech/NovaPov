import { NextResponse } from "next/server";
import { bearer, ops, readJson, uploadImage, type Result } from "@/lib/api/muse";

export const dynamic = "force-dynamic";

const storyFields = {
  title: { type: "string", description: "Headline, up to 200 characters." },
  summary: { type: "string", description: "Short summary, up to 500 characters. Required before submitting." },
  body: { type: "string", description: "The story. Plain text with blank lines between paragraphs. Markdown headings (## ), lists (- ), quotes (> ) and **bold** are supported." },
  category_slug: { type: "string", description: "A slug from list_categories. Required before submitting." },
  sources: { type: "array", description: "Where the facts come from. At least one is required before submitting.", items: { type: "object", properties: { title: { type: "string" }, url: { type: "string" } }, required: ["url"] } },
  cover_image_url: { type: "string", description: "The address returned by upload_image. Leave empty if there is none." },
  images: { type: "array", description: "Up to 8 more pictures, each with an address from upload_image and a caption.", items: { type: "object", properties: { url: { type: "string" }, caption: { type: "string" }, credit: { type: "string" }, creditUrl: { type: "string" } }, required: ["url", "caption"] } },
  cover_image_alt: { type: "string", description: "Describes the cover image. Required with a cover image." },
  cover_image_credit: { type: "string", description: "Who made or owns the cover image." },
};

const TOOLS = [
  { name: "list_categories", description: "List the NovaPov categories you can file a story under.", inputSchema: { type: "object", properties: {} } },
  { name: "list_stories", description: "List published stories and your own drafts, newest first.", inputSchema: { type: "object", properties: { status: { type: "string", enum: ["draft", "in_review", "published"] }, limit: { type: "number" } } } },
  { name: "get_story", description: "Read one published story or one of your own drafts.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "upload_image", description: "Upload one JPG, PNG or WebP picture (max 3 MB) as base64 and get back its NovaPov address, to use as cover_image_url or in images. Only upload pictures you have the right to use.", inputSchema: { type: "object", properties: { content_base64: { type: "string" } }, required: ["content_base64"] } },
  { name: "create_draft", description: "Create a new story as a hidden draft. It is never published by this tool. Facts must come from real sources; do not invent quotes or numbers.", inputSchema: { type: "object", properties: storyFields, required: ["title", "body"] } },
  { name: "update_draft", description: "Change one of your own drafts (only while it is still a draft). Send only the fields to change.", inputSchema: { type: "object", properties: { id: { type: "string" }, ...storyFields }, required: ["id"] } },
  { name: "submit_for_review", description: "Send your draft to the Review Queue. A human (the owner or a super admin) must approve it before anything goes live. This tool cannot publish.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "get_analytics", description: "Read site traffic: total views, unique visitors and the top pages for the last N days (1 to 90).", inputSchema: { type: "object", properties: { days: { type: "number" } } } },
];

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

async function callTool(token: string, name: string, args: Record<string, unknown>): Promise<Result> {
  switch (name) {
    case "list_categories": return ops.categories(token);
    case "list_stories": return ops.list(token, typeof args.status === "string" ? args.status : undefined, typeof args.limit === "number" ? args.limit : undefined);
    case "get_story": return ops.get(token, String(args.id ?? ""));
    case "upload_image": {
      const b64 = typeof args.content_base64 === "string" ? args.content_base64.replace(/^data:[^,]*,/, "") : "";
      return b64 ? uploadImage(token, new Uint8Array(Buffer.from(b64, "base64"))) : { ok: false, status: 400, error: "content_base64 is required." };
    }
    case "create_draft": return ops.create(token, args);
    case "update_draft": { const { id, ...rest } = args; return ops.update(token, String(id ?? ""), rest); }
    case "submit_for_review": return ops.submit(token, String(args.id ?? ""));
    case "get_analytics": return ops.analytics(token, typeof args.days === "number" ? args.days : undefined);
    default: return { ok: false, status: 400, error: "Unknown tool." };
  }
}

async function one(token: string, msg: Rpc): Promise<object | null> {
  const id = msg.id ?? null;
  const reply = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  const fault = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (msg.id === undefined) return null; // notification
  switch (msg.method) {
    case "initialize": {
      const v = typeof obj(msg.params).protocolVersion === "string" ? String(obj(msg.params).protocolVersion) : "2025-03-26";
      return reply({ protocolVersion: v, capabilities: { tools: {} }, serverInfo: { name: "novapov-publishing", version: "1.0.0" }, instructions: "NovaPov publishing for AI writers. You can read stories, write hidden drafts and send them to the Review Queue. You cannot publish: a human approves every story." });
    }
    case "ping": return reply({});
    case "tools/list": return reply({ tools: TOOLS });
    case "tools/call": {
      const p = obj(msg.params);
      if (!TOOLS.some((t) => t.name === p.name)) return fault(-32602, "Unknown tool.");
      const r = await callTool(token, String(p.name), obj(p.arguments));
      return reply({ content: [{ type: "text", text: r.ok ? JSON.stringify(r.data) : r.error }], isError: !r.ok });
    }
    default: return fault(-32601, "Method not found.");
  }
}

export async function POST(req: Request) {
  const headers = { "Cache-Control": "no-store" };
  const token = bearer(req);
  if (!token) return NextResponse.json({ error: "Send your token as: Authorization: Bearer <token>" }, { status: 401, headers: { ...headers, "WWW-Authenticate": "Bearer" } });
  const body = await readJson(req).catch(() => null);
  const raw: unknown = body;
  if (!raw) return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON." } }, { status: 400, headers });
  const res = await one(token, raw as Rpc);
  if (res === null) return new NextResponse(null, { status: 202, headers });
  return NextResponse.json(res, { headers });
}

export function GET() {
  return new NextResponse("This is the NovaPov MCP endpoint. Send JSON-RPC with POST.", { status: 405, headers: { Allow: "POST" } });
}
