
# Add PDF Upload Support for Receipts

## Overview
Currently, the ReceiptCapture component only accepts image files. This plan adds support for uploading PDF receipts, which is common for digital receipts, invoices, and statements.

## Changes Required

### 1. Update ReceiptCapture Component
**File:** `src/components/ReceiptCapture.tsx`

- Modify the file input `accept` attribute to include PDFs: `accept="image/*,application/pdf"`
- Update the `handleFile` function to accept both images and PDFs
- Add conditional preview rendering:
  - **Images**: Display as before using `<img>` tag
  - **PDFs**: Show a PDF icon/preview card with filename since PDFs cannot be previewed inline in the same way
- Update UI text to indicate both images and PDFs are accepted
- Add a new icon (FileText from lucide-react) for PDF indication

### 2. Update Capture Page Text
**File:** `src/pages/Capture.tsx`

- Update the subtitle text from "Take a photo or upload a receipt image" to "Take a photo or upload an image/PDF"

### 3. Rename Component Prop for Clarity
Since the component now handles both images and PDFs, consider renaming:
- `onImageCaptured` to `onFileCaptured` (optional, for semantic accuracy)

## Technical Details

**Updated file type validation:**
```typescript
const handleFile = (file: File) => {
  const isImage = file.type.startsWith("image/");
  const isPDF = file.type === "application/pdf";
  
  if (!isImage && !isPDF) return;
  
  const url = URL.createObjectURL(file);
  setPreview(url);
  setFileType(isPDF ? 'pdf' : 'image');
  onFileCaptured(file, url);
};
```

**PDF Preview Display:**
For PDFs, display a styled card showing:
- PDF icon (FileText)
- Filename
- File size
- Clear button (same as images)

## Visual Flow

```text
+---------------------------+
|  Capture Receipt Screen   |
+---------------------------+
|  [Camera]  [Upload]       |
|                           |
|  Accepts: Images & PDFs   |
+---------------------------+
         |
         v
+---------------------------+
|  Preview (conditional)    |
|  - Image: <img> preview   |
|  - PDF: Icon + filename   |
+---------------------------+
```

## Files to Modify
1. `src/components/ReceiptCapture.tsx` - Add PDF support and preview
2. `src/pages/Capture.tsx` - Update descriptive text
