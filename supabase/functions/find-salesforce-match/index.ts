import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const SF_GATEWAY_URL = "https://connector-gateway.lovable.dev/salesforce";

export interface SalesforceMatch {
  recordType: "lead" | "contact";
  recordId: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  matchedOn: "email" | "phone";
}

function soqlEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function digitsOnly(value: string): string {
  return (value || "").replace(/\D/g, "");
}

function sfHeaders() {
  const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
  const salesforceApiKey = Deno.env.get("SALESFORCE_API_KEY");
  if (!lovableApiKey || !salesforceApiKey) {
    throw new Error("Salesforce connector is not configured");
  }
  return {
    Authorization: `Bearer ${lovableApiKey}`,
    "X-Connection-Api-Key": salesforceApiKey,
  };
}

async function sfGet(path: string, query: string) {
  const res = await fetch(`${SF_GATEWAY_URL}${path}?q=${encodeURIComponent(query)}`, {
    headers: sfHeaders(),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`Salesforce ${path} failed [${res.status}]: ${text}`);
    throw new Error(`Salesforce lookup failed [${res.status}]: ${text}`);
  }
  return JSON.parse(text);
}

async function matchByEmail(email: string): Promise<SalesforceMatch[]> {
  const value = soqlEscape(email.trim().toLowerCase());
  const [leads, contacts] = await Promise.all([
    sfGet(
      "/query",
      `SELECT Id, Name, Email, Phone, Company FROM Lead WHERE Email = '${value}' AND IsConverted = false ORDER BY LastModifiedDate DESC LIMIT 5`,
    ),
    sfGet(
      "/query",
      `SELECT Id, Name, Email, Phone, Account.Name FROM Contact WHERE Email = '${value}' ORDER BY LastModifiedDate DESC LIMIT 5`,
    ),
  ]);

  const matches: SalesforceMatch[] = [];
  for (const r of leads?.records ?? []) {
    matches.push({
      recordType: "lead",
      recordId: r.Id,
      name: r.Name,
      email: r.Email ?? undefined,
      phone: r.Phone ?? undefined,
      company: r.Company ?? undefined,
      matchedOn: "email",
    });
  }
  for (const r of contacts?.records ?? []) {
    matches.push({
      recordType: "contact",
      recordId: r.Id,
      name: r.Name,
      email: r.Email ?? undefined,
      phone: r.Phone ?? undefined,
      company: r.Account?.Name ?? undefined,
      matchedOn: "email",
    });
  }
  return matches;
}

async function matchByPhone(phone: string): Promise<SalesforceMatch[]> {
  const digits = digitsOnly(phone);
  if (digits.length < 7) return [];

  // SOSL phone search normalizes formatting on the Salesforce side.
  const data = await sfGet(
    "/search",
    `FIND {${digits}} IN PHONE FIELDS RETURNING ` +
      `Lead(Id, Name, Email, Phone, MobilePhone, Company WHERE IsConverted = false), ` +
      `Contact(Id, Name, Email, Phone, MobilePhone, Account.Name) LIMIT 10`,
  );

  const matches: SalesforceMatch[] = [];
  for (const r of data?.searchRecords ?? []) {
    const type = r?.attributes?.type;
    if (type !== "Lead" && type !== "Contact") continue;
    matches.push({
      recordType: type === "Lead" ? "lead" : "contact",
      recordId: r.Id,
      name: r.Name,
      email: r.Email ?? undefined,
      phone: r.Phone ?? r.MobilePhone ?? undefined,
      company: type === "Lead" ? (r.Company ?? undefined) : (r.Account?.Name ?? undefined),
      matchedOn: "phone",
    });
  }
  return matches;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const email: string = (body?.email || "").trim();
    const phones: string[] = [body?.phone, body?.mobile]
      .map((p: unknown) => (typeof p === "string" ? p.trim() : ""))
      .filter(Boolean);

    if (!email && phones.length === 0) {
      return new Response(JSON.stringify({ matches: [] }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results = await Promise.all([
      email ? matchByEmail(email) : Promise.resolve([]),
      ...phones.map((p) => matchByPhone(p)),
    ]);

    // Dedupe by record id; an email match wins over a phone match.
    const byId = new Map<string, SalesforceMatch>();
    for (const match of results.flat()) {
      const existing = byId.get(match.recordId);
      if (!existing || (existing.matchedOn === "phone" && match.matchedOn === "email")) {
        byId.set(match.recordId, match);
      }
    }

    return new Response(JSON.stringify({ matches: Array.from(byId.values()) }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error matching Salesforce records:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});