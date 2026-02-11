

## Improve Receipt OCR to Extract More Detail

### Problem
The AI receipt scanner only extracts 4 fields (vendor, amount, date, category) and misses important details. The "Notes" field is always empty, and the vendor name extraction could be more accurate. For example, the HeyGen receipt ($29.00) was returned as "Sample Vendor" at $45.99.

### Solution
Update the backend edge function's AI tool schema and prompt to extract richer data, including a description/notes field with line item details.

### Changes

**1. `supabase/functions/process-receipt/index.ts`**
- Add a `description` field to the `extract_receipt_data` tool schema so the AI returns a summary of what was purchased (e.g. "HeyGen Creator Unlimited Platform - 1x $29.00")
- Improve the prompt to be more explicit: extract the exact vendor/company name from the receipt header, the total amount paid, and generate a concise business purpose description from the line items
- Update model to `google/gemini-3-flash-preview` for better extraction accuracy

**2. `src/pages/Capture.tsx`**
- Map the new `description` field from the OCR response into the form's `description` (Notes) field so it auto-populates

### Technical Details

Updated tool schema adds:
```
description: {
  type: "string",
  description: "A concise summary of what was purchased, including line item names and quantities"
}
```

Updated prompt:
```
Carefully analyze this receipt. Extract:
1. The exact business/company name (not generic - look for the company name in the header/logo area)
2. The total amount paid (final total, not subtotal)
3. The transaction date
4. The best matching category
5. A concise description of what was purchased (include product/service names and quantities)
```

The Capture page will then pass `description: data.description || ""` into the form defaults, auto-filling the Notes field.

