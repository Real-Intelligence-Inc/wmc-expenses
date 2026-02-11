import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const W2X_ENDPOINT = "https://realintelligence.com/customers/expos/00D5e000000HEcP/exhibitors/engine/w2x-engine.php";

function extractSalesforceId(responseText: string): string | null {
  const match = responseText.match(/\b[a-zA-Z0-9]{18}\b/) || responseText.match(/\b[a-zA-Z0-9]{15}\b/);
  return match ? match[0] : null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { reportId, amount, date, description, vendor, category, taskId } = await req.json();

    if (!reportId) throw new Error("Report ID is required");
    if (!amount) throw new Error("Amount is required");
    if (!taskId) throw new Error("Task ID is required");

    // Build description
    const descParts = [vendor, category, description].filter(Boolean);
    const fullDescription = descParts.join(" - ")
      .replace(/[()[\]{}<>]/g, "")
      .replace(/,/g, " ")
      .substring(0, 200);

    console.log("Adding line item to report:", reportId, "task:", taskId, "amount:", amount, "date:", date);

    // Use FormData for multipart/form-data encoding (matches the working HTML form)
    // Field prefixes: ID_ for lookups, string_ for text/number values
    const form = new FormData();
    form.append("retURL", "https://wmc-expenses.lovable.app/");
    form.append("sObj", "MPM4_BASE__Milestone1_Expense__c");
    form.append("string_MPM4_BASE__Amount__c", amount);
    // Convert YYYY-MM-DD to MM/DD/YYYY for Salesforce
    const [y, m, d] = date.split("-");
    const sfDate = `${m}/${d}/${y}`;
    form.append("string_MPM4_BASE__Date_Incurred__c", sfDate);
    form.append("string_MPM4_BASE__Description__c", fullDescription);
    form.append("ID_Expense_Report__c", reportId);
    form.append("ID_MPM4_BASE__Project_Task__c", taskId);

    const response = await fetch(W2X_ENDPOINT, {
      method: "POST",
      body: form,
      redirect: "manual",
    });

    const responseText = await response.text();
    console.log("w2x response:", response.status, responseText);

    // A redirect means success
    if (response.status === 302 || response.status === 301) {
      const location = response.headers.get("Location") || "";
      console.log("Redirect location:", location);
      const lineItemId = extractSalesforceId(location) || extractSalesforceId(responseText);
      console.log("Line item created (from redirect):", lineItemId);
      return new Response(
        JSON.stringify({ success: true, lineItemId }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!response.ok) {
      throw new Error(`HTTP error [${response.status}]: ${responseText}`);
    }

    if (responseText.toUpperCase().includes("ERROR")) {
      throw new Error(`Failed to create line item: ${responseText}`);
    }

    const lineItemId = extractSalesforceId(responseText);
    console.log("Line item created:", lineItemId);

    return new Response(
      JSON.stringify({ success: true, lineItemId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error adding line item:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
