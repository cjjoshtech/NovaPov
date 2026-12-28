import { NextResponse } from "next/server";

export const dynamic = "force-static";

const story = {
  type: "object",
  properties: {
    title: { type: "string", description: "Headline, up to 200 characters." },
    summary: { type: "string", description: "Short summary, up to 500 characters. Required before submitting." },
    body: { type: "string", description: "The story text. Blank line between paragraphs." },
    category_slug: { type: "string", description: "A slug from listCategories. Required before submitting." },
    sources: { type: "array", description: "At least one is required before submitting.", items: { type: "object", properties: { title: { type: "string" }, url: { type: "string" } }, required: ["url"] } },
    cover_image_url: { type: "string", description: "Address returned by uploadImage." },
    cover_image_alt: { type: "string", description: "Describes the cover image. Required with a cover." },
    cover_image_credit: { type: "string", description: "Who made or owns the cover image." },
    images: { type: "array", description: "Up to 8 more pictures.", items: { type: "object", properties: { url: { type: "string" }, caption: { type: "string" }, credit: { type: "string" }, creditUrl: { type: "string" } }, required: ["url", "caption"] } },
  },
};
const idParam = [{ name: "id", in: "path", required: true, schema: { type: "string" } }];
const ok = { "200": { description: "OK" } };

const spec = {
  openapi: "3.1.0",
  info: { title: "NovaPov publishing", version: "1.0.0", description: "Read stories, write hidden drafts, upload pictures and send drafts to the Review Queue. Nothing here can publish: a human approves every story." },
  servers: [{ url: "https://www.novapov.com/api/v1" }],
  security: [{ bearerAuth: [] }],
  components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } } },
  paths: {
    "/categories": { get: { operationId: "listCategories", summary: "List categories", responses: ok } },
    "/stories": {
      get: { operationId: "listStories", summary: "List published stories and your own drafts", parameters: [{ name: "status", in: "query", schema: { type: "string", enum: ["draft", "in_review", "published"] } }, { name: "limit", in: "query", schema: { type: "integer" } }], responses: ok },
      post: { operationId: "createDraft", summary: "Create a hidden draft", requestBody: { required: true, content: { "application/json": { schema: { ...story, required: ["title", "body"] } } } }, responses: ok },
    },
    "/stories/{id}": {
      get: { operationId: "getStory", summary: "Read one story", parameters: idParam, responses: ok },
      patch: { operationId: "updateDraft", summary: "Edit your own draft", parameters: idParam, requestBody: { required: true, content: { "application/json": { schema: story } } }, responses: ok },
    },
    "/stories/{id}/submit": { post: { operationId: "submitForReview", summary: "Send a draft to the Review Queue (a human must approve it)", parameters: idParam, responses: ok } },
    "/uploads": { post: { operationId: "uploadImage", summary: "Upload a JPG, PNG or WebP (max 3 MB); returns its address", requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { content_base64: { type: "string" } }, required: ["content_base64"] } } } }, responses: ok } },
    "/analytics": { get: { operationId: "getAnalytics", summary: "Site traffic for the last N days", parameters: [{ name: "days", in: "query", schema: { type: "integer" } }], responses: ok } },
  },
};

export function GET() {
  return NextResponse.json(spec);
}
