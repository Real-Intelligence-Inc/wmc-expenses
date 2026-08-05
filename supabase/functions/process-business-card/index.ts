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
      name: "extract_business_card",
      description: "Extract contact details from a business card image or PDF",
      parameters: {
        type: "object",
        properties: {
          firstName: { type: "string", description: "Given name" },
          lastName: { type: "string", description: "Family name" },
          title: { type: "string", description: "Job title" },
          company: { type: "string", description: "Company / organization name" },
          email: { type: "string", description: "Email address" },
          phone: { type: "string", description: "Main or office phone number" },
          mobile: { type: "string", description: "Mobile phone number" },
          website: { type: "string", description: "Website URL" },
          street: { type: "string", description: "Street address" },
          city: { type: "string", description: "City" },
          state: { type: "string", description: "State or province" },
          postalCode: { type: "string", description: "Postal / zip code" },
          country: { type: "string", description: "Country" },
          notes: { type: "string", description: "Any other printed text worth keeping (tagline, services, social handles)" },
        },
        required: [
          "firstName", "lastName", "title", "company", "email", "phone",
          "mobile", "website", "street", "city", "state", "postalCode", "country", "notes",
        ],
      },
    },
  },
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { fileData, mimeType } = await req.json();
    if (!fileData) {
      return new Response(JSON.stringify({ error: "No file data provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI service not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const base64Data = fileData.includes(",") ? fileData.split(",")[1] : fileData;
    const mediaType = mimeType || "image/jpeg";

    const content = [
      {
        type: "text",
        text: "Read this business card and extract the person's contact details. Split the full name into first and last name. Return empty strings for anything not printed on the card. Use the extract_business_card function.",
      },
      { type: "image_url", image_url: { url: `data:${mediaType};base64,${base64Data}` } },
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "user", content }],
        tools,
        tool_choice: { type: "function", function: { name: "extract_business_card" } },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "Failed to process business card" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiResponse = await response.json();
    const toolCall = aiResponse.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== "extract_business_card") {
      return new Response(JSON.stringify({ error: "Could not read the business card" }), {
        status: 422,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const extracted = JSON.parse(toolCall.function.arguments);
    console.log("Extracted business card:", extracted);

    return new Response(JSON.stringify(extracted), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error processing business card:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
