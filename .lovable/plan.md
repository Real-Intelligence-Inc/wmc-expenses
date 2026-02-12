

## Add Description Field When Creating a New Expense Report

Currently, clicking "Create New Report" immediately creates the report without any user input. This change adds a required description field (max 255 characters) that the user must fill in before creating the report. The description is sent to Salesforce as `Description__c`.

### What will change

1. **Capture page (`src/pages/Capture.tsx`)** -- When the user clicks "Create New Report", instead of immediately calling the API, show an inline text input (or textarea) for the report description (max 255 chars, required). A "Create" button submits the form, passing the description along.

2. **`useExpenses` hook (`src/hooks/useExpenses.ts`)** -- Update `createReport` to accept a `description` parameter and pass it to the edge function.

3. **Edge function (`supabase/functions/create-expense-report/index.ts`)** -- Accept a `description` field from the request body and include it as `string_Description__c` in the form data sent to w2x. Also fix the unreachable code after the first `return` statement near the bottom.

### Technical details

**`src/pages/Capture.tsx`**
- Add state: `reportDescription` (string), `showNewReportForm` (boolean)
- "Create New Report" button sets `showNewReportForm = true` instead of calling the API
- Render a small form with a `Textarea` (maxLength 255, required) and a "Create" button
- On submit, call `createReport(user.contactId, reportDescription)`

**`src/hooks/useExpenses.ts`**
- Change `createReport` signature from `(contactId: string)` to `(contactId: string, description: string)`
- Pass `description` in the edge function body

**`supabase/functions/create-expense-report/index.ts`**
- Destructure `description` from the request JSON alongside `contactId`
- Add `form.append("string_Description__c", description || "")` to the form data
- Remove the dead code (duplicate return + console.log after the first return on line ~50)
