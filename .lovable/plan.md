
# Updated Expense Submission Flow with Hierarchy

## Understanding the Salesforce Structure

Based on your screenshot and field list, there are two related objects:

**1. Expense Report (Parent)**
- `Expense_Report__c` - The summary record
- Fields: Submitter, Total Expense, Approval Status, Description, etc.

**2. Expense (Line Items)**
- Child records related via `Expense_Report__c` lookup
- Key fields:
  - `MPM4_BASE__Amount__c` - Amount per item
  - `MPM4_BASE__Date_Incurred__c` - Date of expense
  - `MPM4_BASE__Description__c` - Description
  - `Vendor__c` - Vendor lookup
  - `URL_to_Receipt__c` - **Google Drive receipt link**
  - `Expense_Report__c` - Link to parent Expense Report

## Revised Submission Flow

```text
User Captures Receipt
        │
        ▼
┌─────────────────────┐
│ 1. Upload to        │
│    Google Drive     │
│    (User's folder)  │
└─────────────────────┘
        │
        ▼ Returns shareable URL
┌─────────────────────┐
│ 2. Create Expense   │
│    Line Item        │
│    (with URL)       │
└─────────────────────┘
        │
        ▼
┌─────────────────────┐
│ 3. Link to/Create   │
│    Expense Report   │
└─────────────────────┘
```

## Implementation Changes

### 1. Connect Google Drive
Enable the Google Drive connector to upload receipts to user folders.

### 2. Update Edge Function
**File:** `supabase/functions/submit-expense/index.ts`

The function will now:
1. Upload receipt file to Google Drive (user's folder)
2. Get the shareable URL from Drive
3. Create an **Expense line item** record with:
   - `sObj`: The expense line item object (need to confirm API name)
   - `MPM4_BASE__Amount__c`: Amount
   - `MPM4_BASE__Date_Incurred__c`: Date
   - `MPM4_BASE__Description__c`: Category + notes
   - `URL_to_Receipt__c`: Google Drive file URL
   - `Expense_Report__c`: Link to parent report (if applicable)

### 3. UI Updates (Optional)
Consider updating the UI to show:
- Expense Reports as groups
- Individual expenses as line items under each report
- Receipt URL as a clickable link

## Questions to Confirm

Before implementation, we need to clarify:

**a) Expense Line Item API Name**
What is the exact object API name for the line items? From your screenshot, it could be:
- `MPM4_BASE__Project_Expense__c` (from Milestones PM Plus package)
- Or a custom object you've created

**b) Parent Report Linking**
When a user submits an expense:
- Should it create a new Expense Report each time?
- Or add line items to an existing "open" report for that user?
- Or create one report per day/week?

**c) Vendor Field**
The `Vendor__c` field is a Lookup to Account. Should we:
- Skip this field and just use Description
- Create/match Account records by vendor name
- Or is there a text alternative field?

## Files to Modify

| File | Changes |
|------|---------|
| `supabase/functions/submit-expense/index.ts` | Add Google Drive upload, create Expense line item with URL |
| `supabase/config.toml` | Update function config if needed |
| `src/hooks/useExpenses.ts` | Update to match new response structure |
| `src/components/ExpenseCard.tsx` | Optionally add receipt URL link |

## Technical: Google Drive Upload Flow

1. **List folders** in parent directory (`1vN-L8SDe8dSW2uwlYv_trLLU4gKHbDfS`)
2. **Match folder** to user name (e.g., "Steve Kompolt")
3. **Upload file** to that folder
4. **Get shareable link** and return it

## Technical: w2x Call for Line Item

```
POST /w2x-engine.php
Content-Type: application/x-www-form-urlencoded

sObj=<ExpenseLineItemObject>
MPM4_BASE__Amount__c=22.00
MPM4_BASE__Date_Incurred__c=2026-02-08
MPM4_BASE__Description__c=Starbucks - Meals
URL_to_Receipt__c=https://drive.google.com/file/d/xxx/view
Expense_Report__c=<ParentReportId> (if linking to existing)
```

## Next Steps

1. **Confirm** the expense line item object API name
2. **Connect** Google Drive connector
3. **Implement** the updated edge function with Drive upload + w2x call
4. **Test** end-to-end flow
