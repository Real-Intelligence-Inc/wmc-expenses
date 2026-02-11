

# Link Receipt URL to Salesforce Expense Line Item

## Problem
The receipt uploads to Google Drive successfully, but the resulting Google Drive link is never sent to Salesforce. Two gaps exist:
1. The frontend uploads the receipt but discards the returned `webViewLink`
2. The `add-line-item` edge function has no field for `URL_to_Receipt__c`

## Solution
Chain the two calls: upload the receipt first, capture the `webViewLink`, then pass it to `add-line-item` which includes it in the w2x form submission.

## Changes

### 1. `src/hooks/useExpenses.ts` - Capture and pass the Drive link
- Store the `webViewLink` returned from `upload-receipt`
- Pass it as `receiptUrl` in the `add-line-item` call body

### 2. `supabase/functions/add-line-item/index.ts` - Send receipt URL to Salesforce
- Accept optional `receiptUrl` from the request body
- If present, append `string_URL_to_Receipt__c` to the FormData sent to the w2x engine

## Technical Details

In `useExpenses.ts`, the upload block (lines 52-71) will save the `webViewLink` into a variable, and the `add-line-item` invocation (line 74) will include it.

In `add-line-item/index.ts`, line 21 will destructure `receiptUrl`, and a conditional `form.append("string_URL_to_Receipt__c", receiptUrl)` will be added after line 45.

