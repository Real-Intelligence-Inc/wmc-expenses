import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const W2X_ENDPOINT = "https://realintelligence.com/customers/expos/00D5e000000HEcP/exhibitors/engine/w2x-engine.php";

interface ExpensePayload {
  contactId: string;
  amount: string;
  vendor: string;
  category: string;
  description?: string;
  date: string;
  receiptFileData?: string; // base64 for future Google Drive upload
  receiptFileName?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const payload: ExpensePayload = await req.json();
    console.log("Received expense submission:", {
      contactId: payload.contactId,
      amount: payload.amount,
      vendor: payload.vendor,
      category: payload.category,
    });

    // Validate required fields
    if (!payload.contactId) {
      throw new Error("Contact ID is required");
    }
    if (!payload.amount) {
      throw new Error("Amount is required");
    }

    // Build description from vendor + category + notes
    const descriptionParts = [
      payload.vendor,
      payload.category,
      payload.description,
    ].filter(Boolean);
    const fullDescription = descriptionParts.join(" - ");

    // Build form data for w2x endpoint
    const formData = new URLSearchParams();
    formData.append("sObj", "Expense_Report__c");
    formData.append("Submitter__c", payload.contactId);
    formData.append("Total_Expense__c", payload.amount);
    formData.append("Description__c", fullDescription);
    formData.append("Approval_Status__c", "Submitted");

    console.log("Posting to Salesforce w2x:", formData.toString());

    // Post to Salesforce w2x endpoint
    const sfResponse = await fetch(W2X_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    const sfResponseText = await sfResponse.text();
    console.log("Salesforce response status:", sfResponse.status);
    console.log("Salesforce response body:", sfResponseText);

    if (!sfResponse.ok) {
      throw new Error(`Salesforce API error [${sfResponse.status}]: ${sfResponseText}`);
    }

    // TODO: Add Google Drive upload here once connector is configured
    // This will upload the receipt file to the user's folder

    return new Response(
      JSON.stringify({
        success: true,
        message: "Expense submitted successfully",
        salesforceResponse: sfResponseText,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    console.error("Error submitting expense:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
