import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const W2X_ENDPOINT = "https://realintelligence.com/customers/expos/00D5e000000HEcP/exhibitors/engine/w2x-engine.php";

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { reportId, status } = await req.json();
    if (!reportId) throw new Error("Report ID is required");
    if (!status) throw new Error("Status is required");

    const validStatuses = ["Not Submitted", "Submitted", "Approved", "Reimbersed", "Not Approved"];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status. Must be one of: ${validStatuses.join(", ")}`);
    }

    console.log("Updating report status:", reportId, "->", status);

    const form = new FormData();
    form.append("retURL", "https://wmc-expenses.lovable.app/");
    form.append("sObj", "Expense_Report__c");
    form.append("Id", reportId);
    form.append("string_Approval_Status__c", status);

    const response = await fetch(W2X_ENDPOINT, {
      method: "POST",
      body: form,
      redirect: "manual",
    });

    const responseText = await response.text();
    console.log("w2x status update response:", response.status, responseText);

    if (response.status === 302 || response.status === 301 || response.ok) {
      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (responseText.toUpperCase().includes("ERROR")) {
      throw new Error(`Failed to update status: ${responseText}`);
    }

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error updating report status:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
