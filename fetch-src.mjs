// Build step:
// 1) fetch the unchanged site files from the Appwrite table "deploy_files" (files in this upload win)
//    and check them against a known checksum;
// 2) apply small code patches from the table "deploy_patches" in order (exact text replacements,
//    or a whole file when "find" is empty). A patch that does not match stops the build.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const EXPECT = { count: 324, sha: "dd5d191395cd61336b44e318b7a184839dd7b61bae069733bf719ca48e11e6ba" };
const E = (process.env.APPWRITE_SITE_API_ENDPOINT || "https://nyc.cloud.appwrite.io/v1").replace(/\/$/, "");
const P = process.env.APPWRITE_SITE_PROJECT_ID;
const K = process.env.APPWRITE_SITE_API_KEY;
if (!P || !K) {
  if (fs.existsSync("src/app/layout.tsx")) process.exit(0);
  console.error("fetch-src: no Appwrite build key; cannot fetch site files");
  process.exit(1);
}
async function all(table, extra = []) {
  const out = [];
  let cursor = null;
  for (;;) {
    const q = [JSON.stringify({ method: "limit", values: [100] }), ...extra.map((x) => JSON.stringify(x))];
    if (cursor) q.push(JSON.stringify({ method: "cursorAfter", values: [cursor] }));
    const url = `${E}/tablesdb/public/tables/${table}/rows?total=false&` + q.map((x) => "queries[]=" + encodeURIComponent(x)).join("&");
    const r = await fetch(url, { headers: { "X-Appwrite-Project": P, "X-Appwrite-Key": K } });
    if (!r.ok) {
      console.error(`fetch-src: ${table}:`, r.status, await r.text());
      process.exit(1);
    }
    const j = await r.json();
    out.push(...j.rows);
    if (j.rows.length < 100) break;
    cursor = j.rows[j.rows.length - 1].$id;
  }
  return out;
}
const safe = (p) => {
  const s = path.normalize(p);
  if (s.startsWith("..") || path.isAbsolute(s)) throw new Error("bad path " + p);
  return s;
};

const files = new Map();
for (const row of await all("deploy_files")) files.set(row.path, row.content);
const h = createHash("sha256");
let n = 0;
for (const p of [...files.keys()].sort()) {
  const s = safe(p);
  if (fs.existsSync(s)) continue; // changed for Appwrite: the uploaded copy wins
  const content = files.get(p);
  h.update(Buffer.concat([Buffer.from(p), Buffer.from([0]), Buffer.from(content, "utf8"), Buffer.from([0])]));
  n++;
  fs.mkdirSync(path.dirname(s), { recursive: true });
  fs.writeFileSync(s, content);
}
const got = h.digest("hex");
console.log(`fetch-src: ${files.size} files in table, ${n} written, checksum ${got === EXPECT.sha && n === EXPECT.count ? "OK" : "MISMATCH"}`);
if (got !== EXPECT.sha || n !== EXPECT.count) {
  console.error(`fetch-src: expected ${EXPECT.count}/${EXPECT.sha}, got ${n}/${got}`);
  process.exit(1);
}

const patches = (await all("deploy_patches", [{ method: "orderAsc", attribute: "seq" }])).sort((a, b) => a.seq - b.seq);
for (const pt of patches) {
  const s = safe(pt.path);
  if (!pt.find) {
    fs.mkdirSync(path.dirname(s), { recursive: true });
    fs.writeFileSync(s, pt.replace ?? "");
    console.log(`patch ${pt.seq}: wrote ${s}`);
    continue;
  }
  const text = fs.readFileSync(s, "utf8");
  const count = text.split(pt.find).length - 1;
  if (count !== 1) {
    console.error(`patch ${pt.seq}: expected 1 match in ${s}, found ${count}`);
    process.exit(1);
  }
  fs.writeFileSync(s, text.replace(pt.find, () => pt.replace ?? ""));
  console.log(`patch ${pt.seq}: ${s}`);
}
