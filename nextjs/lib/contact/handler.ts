/**
 * Lead submission backend (Round 3 §5).
 *
 *  - Server-side validation (client validation is only a convenience).
 *  - Spam protection: honeypot field + minimum fill time; origin allow-list.
 *  - Rate limiting: 5 submissions / 10 min per hashed IP (database-backed when available, per-instance otherwise).
 *  - Storage: Neon Postgres (`DATABASE_URL`, set by the Vercel Marketplace integration). REQUIRED: an enquiry
 *    only counts as received once it is stored (Round 3 §5); the notification email result is stored with it.
 *  - Notification: Resend REST API (`RESEND_API_KEY`), sent to `CONTACT_TO` (default info@huxentech.com).
 *
 * Secrets are read from server-side environment variables only and are never sent to the browser.
 * Without a database the endpoint answers 503 `not_configured`, and the page falls back to the email-draft flow
 * so no enquiry is lost.
 */
import { createHash } from "node:crypto";

type Lead = {
  form: "contact" | "audit";
  lang: "zh" | "en";
  name: string;
  email: string;
  company: string;
  phone: string;
  website: string;
  industry: string;
  markets: string[];
  services: string[];
  message: string;
  consent: boolean;
  page: string;
};

const MAX_BODY = 20_000;
const RATE = { max: 5, windowMin: 10 };
const memoryHits = new Map<string, number[]>();

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max) : "";
const list = (v: unknown, max: number) =>
  (Array.isArray(v) ? v : typeof v === "string" && v ? [v] : []).map((x) => clean(x, 80)).filter(Boolean).slice(0, max);
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

function allowedOrigin(origin: string | null): boolean {
  if (!origin) return true; // same-origin form posts from some browsers omit Origin
  const allow = [process.env.SITE_URL, "https://huxentech1122.vercel.app", "https://huxentech-nextjs.vercel.app", "https://www.huxentech.com", "https://huxentech.com"];
  try {
    const host = new URL(origin).hostname;
    return allow.some((a) => a && new URL(a).hostname === host) || host === "localhost" || host === "127.0.0.1" || host.endsWith(".vercel.app");
  } catch {
    return false;
  }
}

export function validate(body: Record<string, unknown>): { lead?: Lead; error?: string } {
  const form = body.form === "audit" ? "audit" : "contact";
  const lead: Lead = {
    form,
    lang: body.lang === "zh" ? "zh" : "en",
    name: clean(body.name, 100),
    email: clean(body.email, 254).toLowerCase(),
    company: clean(body.company, 160),
    phone: clean(body.phone, 40),
    website: clean(body.website, 300),
    industry: clean(body.industry, 160),
    markets: list(body.markets ?? body.market, 12),
    services: list(body.services, 12),
    message: clean(body.message, 5000),
    consent: body.consent === true || body.consent === "on" || typeof body.consent === "string" && body.consent.length > 0,
    page: clean(body.page, 300),
  };
  if (!lead.name) return { error: "name" };
  if (!EMAIL.test(lead.email)) return { error: "email" };
  if (form === "contact" && lead.services.length === 0) return { error: "services" };
  // audit forms differ per language (the Chinese form adds industry, markets and consent, enforced in the page);
  // the server enforces what every audit request needs: a valid website address.
  if (form === "audit" && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(lead.website)) return { error: "website" };
  return { lead };
}

async function getSql() {
  const url = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!url) return null;
  const { neon } = await import("@neondatabase/serverless");
  return neon(url);
}

let schemaReady = false;
async function ensureSchema(sql: NonNullable<Awaited<ReturnType<typeof getSql>>>) {
  if (schemaReady) return;
  await sql`CREATE TABLE IF NOT EXISTS leads (
    id bigserial PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    form text NOT NULL, lang text NOT NULL,
    name text NOT NULL, email text NOT NULL, company text, phone text, website text, industry text,
    markets text[], services text[], message text, consent boolean, page text,
    ip_hash text NOT NULL, email_status text
  )`;
  await sql`CREATE INDEX IF NOT EXISTS leads_ip_time ON leads (ip_hash, created_at)`;
  schemaReady = true;
}

function rateLimitedInMemory(key: string): boolean {
  const now = Date.now(), win = RATE.windowMin * 60_000;
  const hits = (memoryHits.get(key) || []).filter((t) => now - t < win);
  hits.push(now);
  memoryHits.set(key, hits);
  return hits.length > RATE.max;
}

async function sendEmail(lead: Lead): Promise<"sent" | "skipped" | "failed"> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "skipped";
  const to = process.env.CONTACT_TO || "info@huxentech.com";
  const from = process.env.CONTACT_FROM || "HUXENTECH Website <onboarding@resend.dev>";
  const subject = `${lead.form === "audit" ? "Free website audit request" : "New website enquiry"} — ${lead.name}${lead.company ? ` (${lead.company})` : ""}`;
  const text = [
    `Form: ${lead.form} (${lead.lang})`, `Name: ${lead.name}`, `Email: ${lead.email}`,
    lead.company && `Company: ${lead.company}`, lead.phone && `Phone / WhatsApp: ${lead.phone}`, lead.website && `Website: ${lead.website}`,
    lead.industry && `Industry: ${lead.industry}`, lead.markets.length && `Target markets: ${lead.markets.join(", ")}`,
    lead.services.length && `Services: ${lead.services.join(", ")}`, lead.form === "audit" && `Privacy consent: ${lead.consent ? "yes" : "no"}`,
    lead.page && `Page: ${lead.page}`, "", lead.message,
  ].filter((l) => l !== false && l !== 0 && l !== undefined).join("\n");
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: lead.email, subject, text }),
    });
    return r.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function handleContact(req: Request): Promise<Response> {
  if (!allowedOrigin(req.headers.get("origin"))) return json(403, { ok: false, error: "origin" });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return json(413, { ok: false, error: "too_large" });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "bad_json" });
  }
  // spam protection: bots fill the hidden field or submit instantly. Answer "ok" so they learn nothing.
  if (clean(body.hp, 200)) return json(200, { ok: true });
  const elapsed = Number(body.t);
  if (!Number.isFinite(elapsed) || elapsed < 2500) return json(400, { ok: false, error: "too_fast" });

  const { lead, error } = validate(body);
  if (!lead) return json(422, { ok: false, error });

  const sql = await getSql();
  if (!sql) return json(503, { ok: false, error: "not_configured" });

  const ip = (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "").split(",")[0].trim();
  const ipHash = createHash("sha256").update(`${process.env.LEAD_SALT || "huxentech"}:${ip}`).digest("hex").slice(0, 32);

  try {
    if (rateLimitedInMemory(ipHash)) return json(429, { ok: false, error: "rate_limited" });
    await ensureSchema(sql);
    const recent = await sql`SELECT count(*)::int AS n FROM leads WHERE ip_hash = ${ipHash} AND created_at > now() - make_interval(mins => ${RATE.windowMin})`;
    if ((recent[0]?.n ?? 0) >= RATE.max) return json(429, { ok: false, error: "rate_limited" });

    // store first: the lead is never lost even if the notification fails
    const rows = await sql`INSERT INTO leads (form, lang, name, email, company, phone, website, industry, markets, services, message, consent, page, ip_hash, email_status)
      VALUES (${lead.form}, ${lead.lang}, ${lead.name}, ${lead.email}, ${lead.company}, ${lead.phone}, ${lead.website}, ${lead.industry},
              ${lead.markets}, ${lead.services}, ${lead.message}, ${lead.consent}, ${lead.page}, ${ipHash}, 'pending') RETURNING id`;
    const emailStatus = await sendEmail(lead);
    await sql`UPDATE leads SET email_status = ${emailStatus} WHERE id = ${rows[0].id}`;
    if (emailStatus === "failed") console.error("lead stored but notification email failed", rows[0].id);
    return json(200, { ok: true, stored: true, email: emailStatus });
  } catch (e) {
    console.error("lead submission failed", e instanceof Error ? e.message : e);
    return json(500, { ok: false, error: "server" });
  }
}
