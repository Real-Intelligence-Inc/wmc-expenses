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
  receiptFileData?: string;
  receiptFileName?: string;
}

/**
 * Posts to the w2x endpoint and returns the response text.
 * Throws if the response contains "ERROR" or is not ok.
 */
async function postToW2X(formData: URLSearchParams, label: string): Promise<string> {
  console.log(`[${label}] Posting to w2x:`, formData.toString());

  const response = await fetch(W2X_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
  });

  const responseText = await response.text();
  console.log(`[${label}] Response status: ${response.status}`);
  console.log(`[${label}] Response body: ${responseText}`);

  if (!response.ok) {
    throw new Error(`${label} HTTP error [${response.status}]: ${responseText}`);
  }

  if (responseText.toUpperCase().includes("ERROR")) {
    throw new Error(`${label} failed: ${responseText}`);
  }

  return responseText;
}

/**
 * Extract a Salesforce record ID (15 or 18 alphanumeric chars) from response text.
 */
function extractSalesforceId(responseText: string): string | null {
  // Salesforce IDs are 15 or 18 alphanumeric characters, often starting with a known prefix
  const match = responseText.match(/\b[a-zA-Z0-9]{18}\b/) || responseText.match(/\b[a-zA-Z0-9]{15}\b/);
  return match ? match[0] : null;
}

serve(async (req) => {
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
      date: payload.date,
    });

    if (!payload.contactId) throw new Error("Contact ID is required");
    if (!payload.amount) throw new Error("Amount is required");

    // Build description - sanitize to avoid special chars that may break w2x form parsing
    const descriptionParts = [payload.vendor, payload.category, payload.description].filter(Boolean);
    const fullDescription = descriptionParts.join(" - ")
      .replace(/[()[\]{}<>]/g, "") // Remove brackets/parens that may break form parsing
      .replace(/,/g, " ")          // Replace commas
      .substring(0, 200);          // Truncate to safe length

    // ── Step 1: Create Parent Expense Report ──
    const parentForm = new URLSearchParams();
    parentForm.append("sObj", "Expense_Report__c");
    parentForm.append("Submitter__c", payload.contactId);
    parentForm.append("Total_Expense__c", payload.amount);
    parentForm.append("Description__c", fullDescription);
    parentForm.append("Approval_Status__c", "Pending");

    const parentResponse = await postToW2X(parentForm, "Parent Expense_Report__c");
    const parentId = extractSalesforceId(parentResponse);

    if (!parentId) {
      throw new Error(`Could not extract parent record ID from response: ${parentResponse}`);
    }

    console.log("Parent Expense Report created with ID:", parentId);

    // ── Step 2: Create Child Expense Line Item ──
    const childForm = new URLSearchParams();
    childForm.append("sObj", "MPM4_BASE__Milestone1_Expense__c");
    childForm.append("MPM4_BASE__Amount__c", payload.amount);
    childForm.append("MPM4_BASE__Date_Incurred__c", payload.date);
    childForm.append("MPM4_BASE__Description__c", fullDescription);
    childForm.append("Expense_Report__c", parentId);
    // URL_to_Receipt__c left empty – will be populated once Google Drive integration is ready

    const childResponse = await postToW2X(childForm, "Child Line Item");
    const childId = extractSalesforceId(childResponse);

    console.log("Child Line Item created with ID:", childId);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Expense report and line item created successfully",
        reportId: parentId,
        lineItemId: childId,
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
