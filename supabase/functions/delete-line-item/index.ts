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
    const { lineItemId } = await req.json();
    if (!lineItemId) throw new Error("Line item ID is required");

    console.log("Deleting line item:", lineItemId);

    const form = new URLSearchParams();
    form.append("retURL", "https://wmc-expenses.lovable.app/");
    form.append("sObj", "MPM4_BASE__Milestone1_Expense__c");
    form.append("action", "delete");
    form.append("Id", lineItemId);

    const response = await fetch(W2X_ENDPOINT, {
      method: "POST",
      body: form.toString(),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      redirect: "manual",
    });

    const responseText = await response.text();
    console.log("w2x delete response:", response.status, responseText);

    // Check for error in response body first
    if (responseText.toUpperCase().includes("ERROR")) {
      throw new Error(`w2x engine error: ${responseText.trim()}`);
    }

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error deleting line item:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
