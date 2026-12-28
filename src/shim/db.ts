/**
 * A small PostgREST / supabase-js compatible query builder on top of Appwrite TablesDB.
 * It keeps the site's existing `.from().select().eq()...` code working unchanged and
 * re-creates the database's row-level security rules and triggers in code.
 */
import { randomUUID } from "node:crypto";
import { TABLES, FKS, UNIQUES, type Col } from "./schema";
import { listRows, createRow, updateRow, deleteRow, AwError, isNextSignal, type Q } from "./aw";
import { readPolicy, writeAllowed, type Ctx } from "./policies";
import { beforeWrite, afterWrite } from "./triggers";

export type PgError = { message: string; code: string; details: string | null; hint: string | null };
export const pgError = (message: string, code = "P0001"): PgError => ({ message, code, details: null, hint: null });
export class PgThrow extends Error {
  pg: PgError;
  constructor(message: string, code = "P0001") {
    super(message);
    this.pg = pgError(message, code);
  }
}

/* ---------------------------------------------------------------- values */

const SB_PREFIX = /https:\/\/hqhvcbtawgpzkhhuygiu\.supabase\.co\/storage\/v1\/object\/public\//g;
export function siteOrigin() {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://www.novapov.com").replace(/\/$/, "");
}
function rewriteUrls(v: unknown): unknown {
  if (typeof v === "string") return v.includes("supabase.co/storage/v1/object/public/") ? v.replace(SB_PREFIX, siteOrigin() + "/storage/v1/object/public/") : v;
  if (Array.isArray(v)) return v.map(rewriteUrls);
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[k] = rewriteUrls(x);
    return o;
  }
  return v;
}

const isJson = (c?: Col) => !!c && (c.t === "jsonb" || c.t === "json");
const isArr = (c?: Col) => !!c && c.t.startsWith("_");
const isNum = (c?: Col) => !!c && ["int2", "int4", "int8", "numeric", "float4", "float8"].includes(c.t);
const isBool = (c?: Col) => !!c && c.t === "bool";
const isTime = (c?: Col) => !!c && (c.t === "timestamptz" || c.t === "timestamp" || c.t === "date");

function colsOf(table: string) {
  const t = TABLES[table];
  if (!t) throw new PgThrow(`relation "public.${table}" does not exist`, "42P01");
  return t.cols;
}

/** Appwrite row -> Postgres-shaped row. */
function fromAw(table: string, r: Record<string, any>) {
  const cols = colsOf(table);
  const o: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(cols)) {
    if (k === "search") continue;
    if (!(k in r)) continue;
    let v = r[k];
    if (v === undefined) v = null;
    if (isJson(c) && typeof v === "string") {
      try {
        v = JSON.parse(v);
      } catch {
        /* keep text */
      }
    }
    if (c.t === "numeric" && typeof v === "number") v = v;
    o[k] = rewriteUrls(v);
  }
  Object.defineProperty(o, "$id", { value: r.$id, enumerable: false });
  return o;
}

/** Postgres-shaped value -> Appwrite value for one column. */
function toAwValue(c: Col | undefined, v: unknown) {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (!c) return v;
  if (isJson(c)) return typeof v === "string" ? v : JSON.stringify(v);
  if (isArr(c)) return Array.isArray(v) ? v : [v];
  if (isBool(c)) return v === true || v === "true" || v === "t";
  if (isNum(c)) {
    const n = typeof v === "number" ? v : Number(v);
    if (c.aw === "integer" || c.aw === "bigint" || c.t !== "numeric") return Math.round(n);
    return n;
  }
  if (isTime(c)) {
    if (v instanceof Date) return v.toISOString();
    return String(v);
  }
  return typeof v === "string" ? v : String(v);
}

function coerce(c: Col | undefined, v: unknown): unknown {
  if (v === null || v === undefined || !c) return v;
  if (isBool(c)) return v === true || v === "true" || v === "t";
  if (isNum(c)) return typeof v === "number" ? v : Number(v);
  return v;
}

function defaultFor(c: Col, ctx: Ctx | null, key: string, table: string) {
  const d = c.d;
  if (!d) {
    if (c.t === "int8" && key === "id" && TABLES[table].pk.join() === "id") return Date.now() * 1000 + Math.floor(Math.random() * 1000);
    return undefined;
  }
  if (d.fn === "uuid") return randomUUID();
  if (d.fn === "now") return new Date().toISOString();
  if (d.fn === "now6mo") {
    const x = new Date();
    x.setMonth(x.getMonth() + 6);
    return x.toISOString();
  }
  if (d.fn === "uid") return ctx?.uid ?? null;
  if ("v" in d) return typeof d.v === "object" && d.v !== null ? JSON.parse(JSON.stringify(d.v)) : d.v;
  return undefined;
}

/* ---------------------------------------------------------------- conditions */

export type Cond =
  | { k: "op"; col: string; op: string; v: unknown }
  | { k: "or"; items: Cond[] }
  | { k: "and"; items: Cond[] }
  | { k: "not"; item: Cond }
  | { k: "js"; fn: (row: Record<string, any>) => boolean | Promise<boolean>; cols?: string[] }
  | { k: "true" }
  | { k: "false" };

function parseValue(raw: string) {
  if (raw === "null") return null;
  return raw.replace(/^"(.*)"$/, "$1");
}

/** Parses a PostgREST logic string like `a.eq.1,b.in.(x,y),and(c.gt.2,d.is.null)`. */
export function parseLogic(s: string): Cond[] {
  const out: Cond[] = [];
  let depth = 0;
  let cur = "";
  const parts: string[] = [];
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur) parts.push(cur);
  for (const p0 of parts) {
    const p = p0.trim();
    const m = /^(not\.)?(and|or)\((.*)\)$/.exec(p);
    if (m) {
      const c: Cond = { k: m[2] as "and" | "or", items: parseLogic(m[3]) };
      out.push(m[1] ? { k: "not", item: c } : c);
      continue;
    }
    const dot = p.indexOf(".");
    const col = p.slice(0, dot);
    let rest = p.slice(dot + 1);
    let neg = false;
    if (rest.startsWith("not.")) {
      neg = true;
      rest = rest.slice(4);
    }
    const d2 = rest.indexOf(".");
    const op = rest.slice(0, d2);
    const raw = rest.slice(d2 + 1);
    let v: unknown;
    if (op === "in") v = raw.replace(/^\(|\)$/g, "").split(",").filter((x) => x !== "").map(parseValue);
    else if (op === "is") v = raw === "null" ? null : raw === "true" ? true : raw === "false" ? false : raw;
    else v = parseValue(raw);
    const c: Cond = { k: "op", col, op, v };
    out.push(neg ? { k: "not", item: c } : c);
  }
  return out;
}

function likeToRe(p: string, ci: boolean) {
  const esc = p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
  return new RegExp("^" + esc + "$", ci ? "is" : "s");
}

function cmpVal(c: Col | undefined, a: unknown) {
  if (a === null || a === undefined) return a;
  if (isTime(c)) return new Date(String(a)).getTime();
  if (isNum(c)) return Number(a);
  return a;
}

async function evalCond(table: string, cond: Cond, row: Record<string, any>): Promise<boolean> {
  const cols = colsOf(table);
  switch (cond.k) {
    case "true":
      return true;
    case "false":
      return false;
    case "js":
      return !!(await cond.fn(row));
    case "not":
      return !(await evalCond(table, cond.item, row));
    case "and":
      for (const c of cond.items) if (!(await evalCond(table, c, row))) return false;
      return true;
    case "or":
      for (const c of cond.items) if (await evalCond(table, c, row)) return true;
      return false;
    case "op": {
      const c = cols[cond.col];
      const a = cmpVal(c, row[cond.col]);
      const raw = row[cond.col];
      const b = cond.op === "in" ? null : cmpVal(c, coerce(c, cond.v));
      switch (cond.op) {
        case "eq":
          return a !== null && a !== undefined && a === b;
        case "neq":
          return a !== null && a !== undefined && a !== b;
        case "gt":
          return a !== null && (a as number) > (b as number);
        case "gte":
          return a !== null && (a as number) >= (b as number);
        case "lt":
          return a !== null && (a as number) < (b as number);
        case "lte":
          return a !== null && (a as number) <= (b as number);
        case "in":
          return (cond.v as unknown[]).map((x) => cmpVal(c, coerce(c, x))).includes(a);
        case "is":
          return cond.v === null ? raw === null || raw === undefined : raw === cond.v;
        case "like":
          return typeof raw === "string" && likeToRe(String(cond.v), false).test(raw);
        case "ilike":
          return typeof raw === "string" && likeToRe(String(cond.v), true).test(raw);
        case "cs": {
          if (Array.isArray(raw)) {
            const want = Array.isArray(cond.v) ? cond.v : String(cond.v).replace(/^\{|\}$/g, "").split(",");
            return want.every((x) => raw.includes(x));
          }
          if (raw && typeof raw === "object") {
            const want = typeof cond.v === "string" ? JSON.parse(cond.v) : cond.v;
            return Object.entries(want as object).every(([k, v]) => JSON.stringify((raw as any)[k]) === JSON.stringify(v));
          }
          return false;
        }
        case "fts": {
          const terms = String(cond.v).toLowerCase().replace(/["']/g, " ").split(/\s+/).filter((w) => w.length > 1 && !["or", "and"].includes(w));
          const hay = [row.title, row.summary, row.body].filter(Boolean).join(" ").toLowerCase();
          return terms.length > 0 && terms.every((t) => (t.startsWith("-") ? !hay.includes(t.slice(1)) : hay.includes(t)));
        }
        default:
          return false;
      }
    }
  }
}

/** Turns a condition into Appwrite queries when it can be done exactly, otherwise returns null. */
function pushdown(table: string, cond: Cond): Q | null | "skip" {
  const cols = colsOf(table);
  switch (cond.k) {
    case "true":
      return "skip";
    case "false":
      return null;
    case "js":
    case "not":
      return null;
    case "and":
    case "or": {
      const qs: Q[] = [];
      for (const it of cond.items) {
        const q = pushdown(table, it);
        if (q === null) return null;
        if (q === "skip") {
          if (cond.k === "or") return "skip";
          continue;
        }
        qs.push(q);
      }
      if (qs.length === 0) return "skip";
      if (qs.length === 1) return qs[0];
      return { method: cond.k, values: qs };
    }
    case "op": {
      const c = cols[cond.col];
      if (!c || isJson(c) || cond.col === "search") return null;
      const val = (x: unknown) => toAwValue(c, coerce(c, x));
      switch (cond.op) {
        case "eq":
          if (cond.v === null) return null;
          if (isArr(c)) return null;
          return { method: "equal", attribute: cond.col, values: [val(cond.v)] };
        case "neq":
          if (cond.v === null || isArr(c)) return null;
          // Postgres "<>" drops NULLs; Appwrite notEqual keeps them, so add isNotNull.
          return { method: "and", values: [{ method: "notEqual", attribute: cond.col, values: [val(cond.v)] }, { method: "isNotNull", attribute: cond.col }] };
        case "gt":
          return { method: "greaterThan", attribute: cond.col, values: [val(cond.v)] };
        case "gte":
          return { method: "greaterThanEqual", attribute: cond.col, values: [val(cond.v)] };
        case "lt":
          return { method: "lessThan", attribute: cond.col, values: [val(cond.v)] };
        case "lte":
          return { method: "lessThanEqual", attribute: cond.col, values: [val(cond.v)] };
        case "in": {
          const arr = (cond.v as unknown[]).filter((x) => x !== null);
          if (arr.length === 0 || arr.length > 100 || isArr(c)) return null;
          return { method: "equal", attribute: cond.col, values: arr.map(val) };
        }
        case "is":
          if (cond.v === null) return { method: "isNull", attribute: cond.col };
          if (cond.v === true || cond.v === false) return { method: "equal", attribute: cond.col, values: [cond.v] };
          return null;
        default:
          return null;
      }
    }
  }
}

/* ---------------------------------------------------------------- select parsing */

type Embed = { alias: string; table: string; hint?: string; inner: boolean; spec: SelectSpec };
type SelectSpec = { star: boolean; cols: { name: string; alias: string }[]; embeds: Embed[] };

function splitTop(s: string) {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}

export function parseSelect(s: string | undefined): SelectSpec {
  const spec: SelectSpec = { star: false, cols: [], embeds: [] };
  const src = (s ?? "*").replace(/\s+/g, " ").trim() || "*";
  for (const part of splitTop(src)) {
    if (part === "*") {
      spec.star = true;
      continue;
    }
    const m = /^(?:([a-zA-Z_][\w]*)\s*:\s*)?([a-zA-Z_][\w]*)(?:!([a-zA-Z_][\w]*))?\s*\((.*)\)$/s.exec(part);
    if (m) {
      const hint = m[3];
      spec.embeds.push({
        alias: m[1] ?? m[2],
        table: m[2],
        hint: hint && hint !== "inner" && hint !== "left" ? hint : undefined,
        inner: hint === "inner",
        spec: parseSelect(m[4]),
      });
      continue;
    }
    const c = /^(?:([a-zA-Z_][\w]*)\s*:\s*)?([a-zA-Z_][\w]*)(?:::\w+)?$/.exec(part);
    if (c) spec.cols.push({ name: c[2], alias: c[1] ?? c[2] });
  }
  if (!spec.star && spec.cols.length === 0 && spec.embeds.length === 0) spec.star = true;
  return spec;
}

function findRelation(from: string, e: Embed) {
  const m2o = FKS.find((f) => f.t === from && f.ft === e.table && (!e.hint || f.con === e.hint || f.c === e.hint));
  if (m2o) return { kind: "m2o" as const, local: m2o.c, remote: m2o.fc };
  const o2m = FKS.find((f) => f.t === e.table && f.ft === from && (!e.hint || f.con === e.hint || f.c === e.hint));
  if (o2m) return { kind: "o2m" as const, local: o2m.fc, remote: o2m.c };
  throw new PgThrow(`Could not find a relationship between '${from}' and '${e.table}'`, "PGRST200");
}

/* ---------------------------------------------------------------- client */

export type DbOptions = { bypass?: boolean; tok?: boolean };
export type CtxSource = () => Promise<Ctx>;

export class Db {
  ctx: CtxSource;
  opts: DbOptions;
  constructor(ctx: CtxSource, opts: DbOptions = {}) {
    this.ctx = ctx;
    this.opts = opts;
  }
  from(table: string) {
    return new Builder(this, table);
  }
  /** Same client, but security-definer style: no row rules, optional publish token for triggers. */
  definer(tok = false) {
    return new Db(this.ctx, { bypass: true, tok });
  }
}

type Order = { col: string; asc: boolean; nullsFirst?: boolean };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
// Typed loosely like supabase-js without generated types: rows are arrays of plain records.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Rec = Record<string, any>;
export type Res<T = any[] | null> = { data: T; error: PgError | null; count: number | null; status: number; statusText: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class Builder<T = any[] | null> implements PromiseLike<Res<T>> {
  db: Db;
  table: string;
  action: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  conds: Cond[] = [];
  selectStr?: string;
  returning = false;
  countMode?: string;
  head = false;
  orders: Order[] = [];
  lim?: number;
  off?: number;
  one: "" | "single" | "maybe" = "";
  payload: any;
  conflict?: string;
  ignoreDup = false;

  constructor(db: Db, table: string) {
    this.db = db;
    this.table = table;
  }

  select(cols?: string, opts?: { count?: string; head?: boolean }) {
    if (this.action === "select") {
      this.selectStr = cols;
      this.countMode = opts?.count;
      this.head = !!opts?.head;
    } else {
      this.returning = true;
      this.selectStr = cols;
    }
    return this;
  }
  insert(values: any, _opts?: any) {
    this.action = "insert";
    this.payload = values;
    return this;
  }
  upsert(values: any, opts?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.action = "upsert";
    this.payload = values;
    this.conflict = opts?.onConflict;
    this.ignoreDup = !!opts?.ignoreDuplicates;
    return this;
  }
  update(values: any) {
    this.action = "update";
    this.payload = values;
    return this;
  }
  delete() {
    this.action = "delete";
    return this;
  }
  private op(col: string, op: string, v: unknown) {
    this.conds.push({ k: "op", col, op, v });
    return this;
  }
  eq(c: string, v: unknown) {
    return this.op(c, "eq", v);
  }
  neq(c: string, v: unknown) {
    return this.op(c, "neq", v);
  }
  gt(c: string, v: unknown) {
    return this.op(c, "gt", v);
  }
  gte(c: string, v: unknown) {
    return this.op(c, "gte", v);
  }
  lt(c: string, v: unknown) {
    return this.op(c, "lt", v);
  }
  lte(c: string, v: unknown) {
    return this.op(c, "lte", v);
  }
  like(c: string, v: string) {
    return this.op(c, "like", v);
  }
  ilike(c: string, v: string) {
    return this.op(c, "ilike", v);
  }
  is(c: string, v: unknown) {
    return this.op(c, "is", v);
  }
  in(c: string, v: unknown[]) {
    return this.op(c, "in", [...(v ?? [])]);
  }
  contains(c: string, v: unknown) {
    return this.op(c, "cs", v);
  }
  match(obj: Record<string, unknown>) {
    for (const [k, v] of Object.entries(obj)) this.eq(k, v);
    return this;
  }
  not(c: string, op: string, v: unknown) {
    let val = v;
    if (op === "in" && typeof v === "string") val = v.replace(/^\(|\)$/g, "").split(",");
    this.conds.push({ k: "not", item: { k: "op", col: c, op, v: val } });
    return this;
  }
  filter(c: string, op: string, v: unknown) {
    if (op.startsWith("not.")) return this.not(c, op.slice(4), v);
    let val = v;
    if (op === "in" && typeof v === "string") val = v.replace(/^\(|\)$/g, "").split(",");
    return this.op(c, op, val);
  }
  or(s: string, _opts?: unknown) {
    this.conds.push({ k: "or", items: parseLogic(s) });
    return this;
  }
  textSearch(c: string, q: string, _opts?: unknown) {
    return this.op(c, "fts", q);
  }
  order(col: string, opts?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.orders.push({ col, asc: opts?.ascending !== false, nullsFirst: opts?.nullsFirst });
    return this;
  }
  limit(n: number) {
    this.lim = n;
    return this;
  }
  range(from: number, to: number) {
    this.off = from;
    this.lim = to - from + 1;
    return this;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  single(): Builder<Rec | null> {
    this.one = "single";
    return this as Builder<Rec | null>;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  maybeSingle(): Builder<Rec | null> {
    this.one = "maybe";
    return this as Builder<Rec | null>;
  }
  returns() {
    return this;
  }
  throwOnError() {
    return this;
  }
  abortSignal() {
    return this;
  }

  then<A = Res<T>, B = never>(onOk?: ((v: Res<T>) => A | PromiseLike<A>) | null, onErr?: ((e: unknown) => B | PromiseLike<B>) | null): PromiseLike<A | B> {
    return this.run().then(onOk, onErr);
  }

  async run(): Promise<Res<T>> {
    try {
      const r = await this.exec();
      return { data: r.data as T, error: null, count: r.count ?? null, status: 200, statusText: "OK" };
    } catch (e) {
      if (isNextSignal(e)) throw e;
      const err =
        e instanceof PgThrow
          ? e.pg
          : e instanceof AwError
            ? pgError(e.message, e.code === 409 ? "23505" : e.code === 404 ? "PGRST116" : String(e.code))
            : pgError(e instanceof Error ? e.message : String(e), "XX000");
      if (!(e instanceof PgThrow)) console.error(`[db] ${this.action} ${this.table}:`, err.message);
      return { data: null as T, error: err, count: null, status: 400, statusText: "Error" };
    }
  }

  /* ---- reading ---- */

  private async policyCond(): Promise<Cond> {
    if (this.db.opts.bypass) return { k: "true" };
    return readPolicy(this.table, await this.db.ctx(), this.db);
  }

  /** Fetches the matching rows (full rows, Postgres-shaped). */
  async fetchRows(extraCols: string[] = [], forWrite = false): Promise<{ rows: Record<string, any>[]; total: number }> {
    const table = this.table;
    const cols = colsOf(table);
    const policy = await this.policyCond();
    if (policy.k === "false") return { rows: [], total: 0 };
    if (this.conds.some((c) => c.k === "op" && c.op === "in" && Array.isArray(c.v) && c.v.length === 0)) return { rows: [], total: 0 };
    const parts = [...this.conds, policy];
    const all: Cond = { k: "and", items: parts };
    const spec = parseSelect(this.selectStr);
    const queries: Q[] = [];
    // Push what Appwrite can filter exactly; anything else is checked in code afterwards.
    const pds = parts.map((c) => pushdown(table, c));
    const exact = pds.every((p) => p !== null);
    for (const p of pds) if (p && p !== "skip") queries.push(p);
    // Select columns (keep rows small: article bodies are big).
    if (!spec.star && !forWrite) {
      const need = new Set<string>(spec.cols.map((c) => c.name));
      for (const e of spec.embeds) {
        try {
          need.add(findRelation(table, e).local);
        } catch {
          /* reported later */
        }
      }
      for (const o of this.orders) need.add(o.col);
      for (const c of extraCols) need.add(c);
      // The rows are checked against the conditions again in code below, so those columns must come back too.
      const used = condCols(all);
      if (used === null) for (const k of Object.keys(cols)) need.add(k);
      else for (const k of used) need.add(k);
      for (const pk of TABLES[table].pk) need.add(pk);
      const valid = [...need].filter((k) => k in cols && k !== "search");
      if (valid.length && valid.length < Object.keys(cols).length) queries.push({ method: "select", values: valid });
    }
    const orderQs: Q[] = this.orders.filter((o) => o.col in cols).map((o) => ({ method: o.asc ? "orderAsc" : "orderDesc", attribute: o.col }));
    if (exact && this.orders.every((o) => o.col in cols)) {
      const lim = this.one ? Math.min(this.lim ?? 2, 2) : this.lim;
      if (lim !== undefined && !this.head) {
        const q = [...queries, ...orderQs, { method: "limit", values: [Math.max(1, Math.min(lim, 5000))] }];
        if (this.off) q.push({ method: "offset", values: [this.off] });
        const res = await listRows(table, q, !!this.countMode);
        let rows = res.rows.map((r) => fromAw(table, r));
        rows = sortRows(table, rows, this.orders);
        return { rows: lim === 0 ? [] : rows, total: res.total ?? rows.length };
      }
      if (this.head) {
        const res = await listRows(table, [...queries, { method: "limit", values: [1] }], true);
        return { rows: [], total: res.total };
      }
    }
    // Fetch everything that matches the pushed part, then finish in code.
    const rows: Record<string, any>[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 30; page++) {
      const q: Q[] = [...queries, { method: "limit", values: [1000] }];
      if (cursor) q.push({ method: "cursorAfter", values: [cursor] });
      const res = await listRows(table, q);
      for (const r of res.rows) rows.push(fromAw(table, r));
      if (res.rows.length < 1000) break;
      cursor = res.rows[res.rows.length - 1].$id;
    }
    const kept: Record<string, any>[] = [];
    for (const r of rows) if (await evalCond(table, all, r)) kept.push(r);
    const sorted = sortRows(table, kept, this.orders);
    const total = sorted.length;
    const start = this.off ?? 0;
    const end = this.lim !== undefined ? start + this.lim : undefined;
    return { rows: sorted.slice(start, end), total };
  }

  private async shape(rows: Record<string, any>[], spec: SelectSpec, table: string): Promise<Record<string, any>[]> {
    const out = rows.map((r) => {
      const o: Record<string, any> = {};
      if (spec.star) for (const [k, v] of Object.entries(r)) o[k] = v;
      for (const c of spec.cols) o[c.alias] = r[c.name] ?? null;
      return o;
    });
    for (const e of spec.embeds) {
      const rel = findRelation(table, e);
      const keys = [...new Set(rows.map((r) => r[rel.local]).filter((v) => v !== null && v !== undefined))];
      const found: Record<string, any>[] = [];
      for (let i = 0; i < keys.length; i += 100) {
        const b = new Builder(this.db, e.table);
        b.selectStr = undefined;
        b.conds.push({ k: "op", col: rel.remote, op: "in", v: keys.slice(i, i + 100) });
        const sub = await b.fetchRows();
        found.push(...sub.rows);
      }
      const shaped = await this.shape(found, e.spec, e.table);
      const byKey = new Map<string, Record<string, any>[]>();
      found.forEach((f, i) => {
        const k = String(f[rel.remote]);
        if (!byKey.has(k)) byKey.set(k, []);
        byKey.get(k)!.push(shaped[i]);
      });
      rows.forEach((r, i) => {
        const list = byKey.get(String(r[rel.local])) ?? [];
        out[i][e.alias] = rel.kind === "m2o" ? (list[0] ?? null) : list;
      });
      if (e.inner) {
        for (let i = out.length - 1; i >= 0; i--) {
          const v = out[i][e.alias];
          if (v === null || (Array.isArray(v) && v.length === 0)) out.splice(i, 1);
        }
      }
    }
    return out;
  }

  private finish(rows: Record<string, any>[], count?: number) {
    if (this.one) {
      if (rows.length > 1) throw new PgThrow("JSON object requested, multiple (or no) rows returned", "PGRST116");
      if (rows.length === 0) {
        if (this.one === "single") throw new PgThrow("JSON object requested, multiple (or no) rows returned", "PGRST116");
        return { data: null, count };
      }
      return { data: rows[0], count };
    }
    return { data: rows, count };
  }

  private async exec(): Promise<{ data: any; count?: number }> {
    if (this.action === "select") {
      const { rows, total } = await this.fetchRows();
      if (this.head) return { data: null, count: total };
      const shaped = await this.shape(rows, parseSelect(this.selectStr), this.table);
      return this.finish(shaped, this.countMode ? total : undefined);
    }
    const ctx = await this.db.ctx();
    let written: Record<string, any>[] = [];
    if (this.action === "insert" || this.action === "upsert") {
      const list = Array.isArray(this.payload) ? this.payload : [this.payload];
      for (const item of list) written.push(...(await this.writeOne(ctx, item)));
    } else if (this.action === "update") {
      const { rows } = await this.fetchRows([], true);
      for (const old of rows) {
        const res = await this.applyUpdate(ctx, old, this.payload);
        if (res) written.push(res);
      }
    } else if (this.action === "delete") {
      const { rows } = await this.fetchRows([], true);
      for (const old of rows) {
        if (!this.db.opts.bypass && !(await writeAllowed(this.table, "delete", ctx, old, null, this.db))) continue;
        await beforeWrite(this.table, "delete", { ctx, db: this.db, tok: !!this.db.opts.tok }, null, old);
        await deleteRow(this.table, (old as any).$id);
        written.push(old);
      }
    }
    if (!this.returning) return { data: null };
    written = written.filter(Boolean);
    const shaped = await this.shape(written, parseSelect(this.selectStr), this.table);
    return this.finish(shaped);
  }

  private async findExisting(row: Record<string, any>, cols: string[]) {
    if (cols.some((c) => row[c] === undefined || row[c] === null)) return null;
    const b = new Builder(this.db.definer(), this.table);
    for (const c of cols) b.conds.push({ k: "op", col: c, op: "eq", v: row[c] });
    const { rows } = await b.fetchRows([], true);
    return rows[0] ?? null;
  }

  private async writeOne(ctx: Ctx, item: Record<string, any>): Promise<Record<string, any>[]> {
    const table = this.table;
    const meta = TABLES[table];
    const cols = colsOf(table);
    if (this.action === "upsert") {
      const keyCols = (this.conflict ?? meta.pk.join(",")).split(",").map((s) => s.trim().replace(/"/g, ""));
      const existing = await this.findExisting(item, keyCols);
      if (existing) {
        if (this.ignoreDup) return [];
        // Supabase upsert = insert … on conflict do update: needs update rights on the row.
        if (!this.db.opts.bypass && !(await writeAllowed(table, "update", ctx, existing, { ...existing, ...item }, this.db))) {
          throw new PgThrow(`new row violates row-level security policy for table "${table}"`, "42501");
        }
        const r = await this.applyUpdate(ctx, existing, item, true);
        return r ? [r] : [];
      }
    }
    const row: Record<string, any> = {};
    for (const [k, c] of Object.entries(cols)) {
      if (k === "search") continue;
      if (item[k] !== undefined) row[k] = coerce(c, item[k]);
      else {
        const d = defaultFor(c, ctx, k, table);
        if (d !== undefined) row[k] = d;
        else row[k] = null;
      }
    }
    for (const k of Object.keys(item)) if (!(k in cols)) throw new PgThrow(`Could not find the '${k}' column of '${table}' in the schema cache`, "PGRST204");
    await beforeWrite(table, "insert", { ctx, db: this.db, tok: !!this.db.opts.tok }, row, null);
    for (const [k, c] of Object.entries(cols)) {
      if (k === "search") continue;
      if (!c.n && (row[k] === null || row[k] === undefined)) throw new PgThrow(`null value in column "${k}" of relation "${table}" violates not-null constraint`, "23502");
    }
    if (!this.db.opts.bypass && !(await writeAllowed(table, "insert", ctx, null, row, this.db))) {
      throw new PgThrow(`new row violates row-level security policy for table "${table}"`, "42501");
    }
    // Unique checks (Appwrite indexes may be missing after the import).
    for (const u of [meta.pk, ...UNIQUES.filter((x) => x.t === table).map((x) => x.cols.map((c) => c.replace(/"/g, "")))]) {
      const ex = await this.findExisting(row, u);
      if (ex) throw new PgThrow(`duplicate key value violates unique constraint "${table}_${u.join("_")}_key"`, "23505");
    }
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      const c = cols[k];
      if (!c?.aw) continue;
      data[k] = toAwValue(c, v);
    }
    const pk = meta.pk.length === 1 ? String(row[meta.pk[0]] ?? "") : "";
    const rowId = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(pk) ? pk : randomUUID().replace(/-/g, "").slice(0, 20);
    const created = await createRow(table, rowId, data);
    const saved = fromAw(table, created as Record<string, any>);
    await afterWrite(table, "insert", { ctx, db: this.db, tok: !!this.db.opts.tok }, saved, null);
    return [saved];
  }

  private async applyUpdate(ctx: Ctx, old: Record<string, any>, values: Record<string, any>, skipCheck = false) {
    const table = this.table;
    const cols = colsOf(table);
    const next: Record<string, any> = { ...old };
    for (const [k, v] of Object.entries(values ?? {})) {
      if (!(k in cols)) throw new PgThrow(`Could not find the '${k}' column of '${table}' in the schema cache`, "PGRST204");
      next[k] = coerce(cols[k], v);
    }
    if (!skipCheck && !this.db.opts.bypass && !(await writeAllowed(table, "update", ctx, old, next, this.db))) {
      return null;
    }
    await beforeWrite(table, "update", { ctx, db: this.db, tok: !!this.db.opts.tok }, next, old);
    if (!this.db.opts.bypass && !(await writeAllowed(table, "update-check", ctx, old, next, this.db))) {
      throw new PgThrow(`new row violates row-level security policy for table "${table}"`, "42501");
    }
    const data: Record<string, unknown> = {};
    for (const [k, c] of Object.entries(cols)) {
      if (!c.aw || k === "search") continue;
      if (JSON.stringify(next[k]) !== JSON.stringify(old[k])) data[k] = toAwValue(c, next[k]);
    }
    let saved = next;
    if (Object.keys(data).length) {
      const res = await updateRow(table, (old as any).$id, data);
      saved = fromAw(table, res as Record<string, any>);
    } else Object.defineProperty(saved, "$id", { value: (old as any).$id, enumerable: false });
    await afterWrite(table, "update", { ctx, db: this.db, tok: !!this.db.opts.tok }, saved, old);
    return saved;
  }
}

/** Columns a condition reads, or null when it runs custom code (needs the whole row). */
function condCols(c: Cond): Set<string> | null {
  const s = new Set<string>();
  const walk = (x: Cond): boolean => {
    if (x.k === "js") {
      if (!x.cols) return false;
      x.cols.forEach((k) => s.add(k));
      return true;
    }
    if (x.k === "op") {
      s.add(x.col);
      if (x.op === "fts") ["title", "summary", "body"].forEach((k) => s.add(k));
      return true;
    }
    if (x.k === "not") return walk(x.item);
    if (x.k === "and" || x.k === "or") return x.items.every(walk);
    return true;
  };
  return walk(c) ? s : null;
}

function sortRows(table: string, rows: Record<string, any>[], orders: Order[]) {
  if (!orders.length) return rows;
  const cols = colsOf(table);
  return [...rows].sort((a, b) => {
    for (const o of orders) {
      const c = cols[o.col];
      const x = cmpVal(c, a[o.col]);
      const y = cmpVal(c, b[o.col]);
      const nullsFirst = o.nullsFirst ?? !o.asc;
      if (x === y) continue;
      if (x === null || x === undefined) return nullsFirst ? -1 : 1;
      if (y === null || y === undefined) return nullsFirst ? 1 : -1;
      const r = (x as any) < (y as any) ? -1 : 1;
      return o.asc ? r : -r;
    }
    return 0;
  });
}
