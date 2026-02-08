

# Implement Real OCR for Images and PDFs

## Overview
Replace the mock OCR simulation with real AI-powered document processing using Lovable AI. This will enable automatic extraction of vendor name, amount, and date from both image receipts and PDF documents.

## Architecture

```text
+------------------+     +-------------------+     +------------------+
|  Receipt Upload  | --> |  Edge Function    | --> |  Lovable AI      |
|  (Image or PDF)  |     |  process-receipt  |     |  (Gemini Vision) |
+------------------+     +-------------------+     +------------------+
                                  |
                                  v
                         +------------------+
                         |  Extracted Data  |
                         |  vendor, amount, |
                         |  date, category  |
                         +------------------+
```

## Changes Required

### 1. Create Edge Function for OCR Processing
**File:** `supabase/functions/process-receipt/index.ts`

- Accept base64-encoded file data (works for both images and PDFs)
- Use Lovable AI with `google/gemini-2.5-flash` model (supports vision/document understanding)
- Extract structured data using tool calling for reliable JSON output
- Return vendor, amount, date, and suggested category

### 2. Update Capture Page
**File:** `src/pages/Capture.tsx`

- Convert uploaded file to base64
- Call the `process-receipt` edge function instead of simulating OCR
- Handle errors gracefully with user-friendly messages
- Display extracted data in the expense form

### 3. Update Supabase Config
**File:** `supabase/config.toml`

- Add the new `process-receipt` function configuration

## Technical Details

**Edge Function - Structured Output with Tool Calling:**
```typescript
const tools = [{
  type: "function",
  function: {
    name: "extract_receipt_data",
    description: "Extract expense data from a receipt",
    parameters: {
      type: "object",
      properties: {
        vendor: { type: "string", description: "Business/vendor name" },
        amount: { type: "string", description: "Total amount (numbers only)" },
        date: { type: "string", description: "Date in YYYY-MM-DD format" },
        category: { 
          type: "string", 
          enum: ["Meals & Entertainment", "Travel", "Transportation", 
                 "Lodging", "Office Supplies", "Software", "Phone & Internet", "Other"]
        }
      },
      required: ["vendor", "amount", "date", "category"]
    }
  }
}];
```

**File to Base64 Conversion (Frontend):**
```typescript
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
  });
};
```

**API Call Structure:**
```typescript
const response = await supabase.functions.invoke('process-receipt', {
  body: { 
    fileData: base64Data,
    mimeType: file.type // "image/jpeg", "image/png", or "application/pdf"
  }
});
```

## Why Gemini for PDFs?
- Gemini 2.5 Flash natively supports PDF document understanding
- Can process multi-page PDFs and extract text + layout
- No need for separate PDF-to-image conversion
- Same API works for both images and PDFs

## Files to Create/Modify
1. **Create:** `supabase/functions/process-receipt/index.ts` - AI-powered OCR endpoint
2. **Modify:** `supabase/config.toml` - Add function configuration
3. **Modify:** `src/pages/Capture.tsx` - Integrate real OCR API call

## Error Handling
- Network errors: Show toast with retry option
- AI rate limits (429): Display "Please try again in a moment"
- Invalid file: Show "Could not read receipt, please try another file"
- Partial extraction: Pre-fill available fields, let user complete the rest

