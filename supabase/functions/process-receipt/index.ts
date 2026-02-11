import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const tools = [
  {
    type: "function",
    function: {
      name: "extract_receipt_data",
      description: "Extract expense data from a receipt image or PDF",
      parameters: {
        type: "object",
        properties: {
          vendor: {
            type: "string",
            description: "The business or vendor name from the receipt",
          },
          amount: {
            type: "string",
            description: "The total amount paid (numbers only, no currency symbol)",
          },
          date: {
            type: "string",
            description: "The transaction date in YYYY-MM-DD format",
          },
          category: {
            type: "string",
            enum: [
              "Meals & Entertainment",
              "Travel",
              "Transportation",
              "Lodging",
              "Office Supplies",
              "Software",
              "Phone & Internet",
              "Other",
            ],
            description: "The expense category that best fits this receipt",
          },
          description: {
            type: "string",
            description: "A concise summary of what was purchased, including product/service names and quantities",
          },
        },
        required: ["vendor", "amount", "date", "category", "description"],
      },
    },
  },
];

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { fileData, mimeType } = await req.json();

    if (!fileData) {
      return new Response(
        JSON.stringify({ error: "No file data provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Extract base64 data (remove data URL prefix if present)
    const base64Data = fileData.includes(",") ? fileData.split(",")[1] : fileData;

    // Determine media type for the API
    const mediaType = mimeType || "image/jpeg";

    console.log(`Processing receipt: ${mediaType}, size: ${base64Data.length} chars`);

    // Build the content array for the AI request
    const content = [
      {
        type: "text",
        text: "Carefully analyze this receipt. Extract:\n1. The exact business/company name (not generic - look for the company name in the header/logo area)\n2. The total amount paid (final total after tax, not subtotal - numbers only, no currency symbol)\n3. The transaction date in YYYY-MM-DD format\n4. The best matching expense category\n5. A concise description of what was purchased (include product/service names and quantities)\n\nUse the extract_receipt_data function to return the structured data.",
      },
      {
        type: "image_url",
        image_url: {
          url: `data:${mediaType};base64,${base64Data}`,
        },
      },
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "user",
            content,
          },
        ],
        tools,
        tool_choice: { type: "function", function: { name: "extract_receipt_data" } },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: "Failed to process receipt" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiResponse = await response.json();
    console.log("AI response received:", JSON.stringify(aiResponse, null, 2));

    // Extract the tool call result
    const toolCall = aiResponse.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== "extract_receipt_data") {
      console.error("No valid tool call in response");
      return new Response(
        JSON.stringify({ error: "Could not extract receipt data" }),
        { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const extractedData = JSON.parse(toolCall.function.arguments);
    console.log("Extracted data:", extractedData);

    return new Response(JSON.stringify(extractedData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error processing receipt:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
