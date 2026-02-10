

## Fix and Implement Two-Step Expense Submission

### Problem
The current `submit-expense` edge function creates only the parent `Expense_Report__c` record, and it's failing with `ERROR creating the record!` from the Salesforce w2x endpoint. Additionally, it doesn't create the child expense line item (`MPM4_BASE__Milestone1_Expense__c`).

### What Changes

**File: `supabase/functions/submit-expense/index.ts`** -- Full rewrite of the submission logic:

**Step 1 -- Create Parent Expense Report**
```
POST w2x-engine.php
sObj=Expense_Report__c
Submitter__c=<contactId>
Total_Expense__c=<amount>
Description__c=<vendor - category - notes>
Approval_Status__c=Submitted
```

- Parse the response to extract the new record ID (the w2x endpoint returns the created record ID on success)
- Check the response body for `ERROR` string to detect failures (since the endpoint returns HTTP 200 even on errors)

**Step 2 -- Create Child Expense Line Item**
```
POST w2x-engine.php
sObj=MPM4_BASE__Milestone1_Expense__c
MPM4_BASE__Amount__c=<amount>
MPM4_BASE__Date_Incurred__c=<date>
MPM4_BASE__Description__c=<vendor - category - notes>
Expense_Report__c=<parentReportId from Step 1>
```

- Link the line item to the parent report using the ID from Step 1
- Skip `Vendor__c` (it's a lookup field); include vendor name in description
- `URL_to_Receipt__c` will be left empty for now (placeholder for Google Drive integration later)

**Key fixes:**
- Add response body error checking (detect `ERROR` in response text even with 200 status)
- Parse the w2x response to extract the created record ID for parent-child linking
- Return both record IDs in the response for debugging

**File: `src/hooks/useExpenses.ts`** -- Minor update to handle the new response structure (both report ID and line item ID returned).

### Technical Details

**w2x Response Parsing:**
The w2x endpoint likely returns the Salesforce record ID in the response body on success. The function will:
1. Check for `ERROR` substring in the response body
2. If no error, extract the record ID (likely a 15 or 18 character Salesforce ID)
3. Use that ID as the `Expense_Report__c` value when creating the child line item

**Error Handling:**
- If parent creation fails, abort and return error (don't create orphaned line items)
- If child creation fails, return partial success with the parent ID so it can be retried
- Improved error detection that checks response body content, not just HTTP status

### Files Modified
| File | Change |
|------|--------|
| `supabase/functions/submit-expense/index.ts` | Two-step w2x flow: create parent report, then child line item linked to it |
| `src/hooks/useExpenses.ts` | Handle updated response with both record IDs |

