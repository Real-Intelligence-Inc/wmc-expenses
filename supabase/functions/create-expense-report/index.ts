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
    const { contactId } = await req.json();
    if (!contactId) throw new Error("Contact ID is required");

    console.log("Creating expense report for contact:", contactId);

    // Use FormData for multipart/form-data encoding (matches the working HTML form)
    const form = new FormData();
    form.append("retURL", "https://wmc-expenses.lovable.app/");
    form.append("sObj", "Expense_Report__c");
    form.append("ID_Submitter__c", contactId);

    const response = await fetch(W2X_ENDPOINT, {
      method: "POST",
      // Don't set Content-Type header — fetch sets it automatically with boundary for FormData
      body: form,
      redirect: "manual", // Don't follow redirect to retURL
    });

    const responseText = await response.text();
    console.log("w2x response:", response.status, responseText);

    // A 302 redirect means success — the Location header or response body may contain the ID
    if (response.status === 302 || response.status === 301) {
      const location = response.headers.get("Location") || "";
      console.log("Redirect location:", location);
      // Try to extract ID from location or response body
      const reportId = extractSalesforceId(location) || extractSalesforceId(responseText);
      if (reportId) {
        console.log("Expense report created (from redirect):", reportId);
        return new Response(
          JSON.stringify({ success: true, reportId }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    if (!response.ok && response.status !== 302 && response.status !== 301) {
      throw new Error(`HTTP error [${response.status}]: ${responseText}`);
    }

    if (responseText.toUpperCase().includes("ERROR")) {
      throw new Error(`Failed to create expense report: ${responseText}`);
    }

    const reportId = extractSalesforceId(responseText);
    if (!reportId) {
      throw new Error(`Could not extract report ID from: ${responseText}`);
    }

    console.log("Expense report created:", reportId);

    return new Response(
      JSON.stringify({ success: true, reportId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error creating expense report:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
