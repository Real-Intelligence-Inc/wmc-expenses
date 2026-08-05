import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const W2X_ENDPOINT = "https://realintelligence.com/customers/expos/00D5e000000HEcP/exhibitors/engine/w2x-engine.php";
const RET_URL = "https://wmc-expenses.lovable.app/";
const SF_GATEWAY_URL = "https://connector-gateway.lovable.dev/salesforce";

interface CardData {
  firstName?: string;
  lastName?: string;
  title?: string;
  company?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  website?: string;
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  notes?: string;
}

function extractSalesforceId(text: string): string | null {
  const match = text.match(/\b[a-zA-Z0-9]{18}\b/) || text.match(/\b[a-zA-Z0-9]{15}\b/);
  return match ? match[0] : null;
}

function add(form: URLSearchParams, key: string, value?: string, max = 255) {
  const v = (value || "").trim();
  if (v) form.append(key, v.substring(0, max));
}

async function postW2x(form: URLSearchParams, label: string): Promise<string | null> {
  const response = await fetch(W2X_ENDPOINT, {
    method: "POST",
    body: form.toString(),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    redirect: "manual",
  });

  const responseText = await response.text();
  console.log(`${label} w2x response:`, response.status, responseText.substring(0, 500));

  if (response.status === 301 || response.status === 302) {
    const location = response.headers.get("Location") || "";
    return extractSalesforceId(location) || extractSalesforceId(responseText);
  }

  if (!response.ok) throw new Error(`${label} failed [${response.status}]: ${responseText}`);
  if (responseText.toUpperCase().includes("ERROR")) throw new Error(`${label} failed: ${responseText}`);

  return extractSalesforceId(responseText);
}

// Escape a value for safe use inside a SOQL string literal
function soqlEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

async function findAccountByName(company: string): Promise<{ id: string; name: string } | null> {
  const name = company.trim();
  if (!name) return null;

  const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
  const salesforceApiKey = Deno.env.get("SALESFORCE_API_KEY");
  if (!lovableApiKey || !salesforceApiKey) {
    console.warn("Salesforce connector secrets missing — skipping Account lookup");
    return null;
  }

  const escaped = soqlEscape(name);
  const soql =
    `SELECT Id, Name FROM Account WHERE Name = '${escaped}' OR Name LIKE '${escaped}%' ` +
    `ORDER BY CreatedDate DESC LIMIT 1`;

  try {
    const res = await fetch(`${SF_GATEWAY_URL}/query?q=${encodeURIComponent(soql)}`, {
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "X-Connection-Api-Key": salesforceApiKey,
      },
    });
    if (!res.ok) {
      console.error(`Account lookup failed [${res.status}]: ${await res.text()}`);
      return null;
    }
    const data = await res.json();
    const record = data?.records?.[0];
    if (!record?.Id) return null;
    return { id: record.Id, name: record.Name || name };
  } catch (err) {
    console.warn("Account lookup error (continuing):", err);
    return null;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const recordType: "lead" | "contact" = body.recordType === "contact" ? "contact" : "lead";
    const card: CardData = body.card || {};
    const receiptUrl: string | undefined = body.cardImageUrl;
    const accountIdInput: string | undefined = body.accountId;

    const lastName = (card.lastName || "").trim() || (card.firstName || "").trim() || "Unknown";
    const company = (card.company || "").trim();

    const description = [card.notes, receiptUrl ? `Business card: ${receiptUrl}` : ""]
      .filter(Boolean)
      .join("\n");

    if (recordType === "lead") {
      const form = new URLSearchParams();
      form.append("retURL", RET_URL);
      form.append("sObj", "Lead");
      add(form, "string_LastName", lastName, 80);
      add(form, "string_FirstName", card.firstName, 40);
      add(form, "string_Company", company || `${lastName} (unknown company)`, 255);
      add(form, "string_Title", card.title, 128);
      add(form, "string_Email", card.email, 80);
      add(form, "string_Phone", card.phone, 40);
      add(form, "string_MobilePhone", card.mobile, 40);
      add(form, "string_Website", card.website, 255);
      add(form, "string_Street", card.street, 255);
      add(form, "string_City", card.city, 40);
      add(form, "string_State", card.state, 80);
      add(form, "string_PostalCode", card.postalCode, 20);
      add(form, "string_Country", card.country, 80);
      add(form, "string_Description", description, 3000);

      const leadId = await postW2x(form, "Lead");
      return new Response(
        JSON.stringify({ success: true, recordType: "lead", recordId: leadId }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Contact path — resolve or create the Account first
    let accountId = accountIdInput || null;
    let accountName = company;
    let accountCreated = false;

    if (!accountId) {
      const existing = await findAccountByName(company);
      if (existing) {
        accountId = existing.id;
        accountName = existing.name;
      }
    }

    if (!accountId) {
      if (!company) throw new Error("A company name is required to create a Contact");
      const accForm = new URLSearchParams();
      accForm.append("retURL", RET_URL);
      accForm.append("sObj", "Account");
      add(accForm, "string_Name", company, 255);
      add(accForm, "string_Website", card.website, 255);
      add(accForm, "string_Phone", card.phone, 40);
      add(accForm, "string_BillingStreet", card.street, 255);
      add(accForm, "string_BillingCity", card.city, 40);
      add(accForm, "string_BillingState", card.state, 80);
      add(accForm, "string_BillingPostalCode", card.postalCode, 20);
      add(accForm, "string_BillingCountry", card.country, 80);

      accountId = await postW2x(accForm, "Account");
      accountCreated = true;
      if (!accountId) {
        console.warn("Account created but no ID returned from w2x");
      }
    }

    const conForm = new URLSearchParams();
    conForm.append("retURL", RET_URL);
    conForm.append("sObj", "Contact");
    if (accountId) conForm.append("ID_AccountId", accountId);
    add(conForm, "string_LastName", lastName, 80);
    add(conForm, "string_FirstName", card.firstName, 40);
    add(conForm, "string_Title", card.title, 128);
    add(conForm, "string_Email", card.email, 80);
    add(conForm, "string_Phone", card.phone, 40);
    add(conForm, "string_MobilePhone", card.mobile, 40);
    add(conForm, "string_MailingStreet", card.street, 255);
    add(conForm, "string_MailingCity", card.city, 40);
    add(conForm, "string_MailingState", card.state, 80);
    add(conForm, "string_MailingPostalCode", card.postalCode, 20);
    add(conForm, "string_MailingCountry", card.country, 80);
    add(conForm, "string_Description", description, 3000);

    const contactId = await postW2x(conForm, "Contact");

    return new Response(
      JSON.stringify({
        success: true,
        recordType: "contact",
        recordId: contactId,
        accountId,
        accountName,
        accountCreated,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error creating Salesforce record:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
