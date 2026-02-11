

# Split Expense Submission into Two Steps

## Problem
The current flow tries to create both an Expense Report and a Line Item in a single call, but the w2x engine is rejecting the parent Expense Report creation. The likely cause is that too many fields are being sent -- the w2x engine may only need the `Submitter__c` to create the parent, with other fields being optional or causing validation errors.

## New Flow

```text
Step 1: Create Expense Report          Step 2: Add Line Item(s) to it
+----------------------------+         +----------------------------+
| User taps "New Expense"    |         | User captures receipt      |
| -> App creates parent      |         | -> OCR extracts data       |
|    Expense_Report__c with  |         | -> User confirms details   |
|    just Submitter__c       |         | -> App creates child       |
| -> Returns report ID       |         |    line item under the     |
| -> Navigates to Capture    |         |    parent report ID        |
+----------------------------+         +----------------------------+
```

## Changes

### 1. New Edge Function: `create-expense-report`
- Accepts only `contactId` (Submitter__c) as required field
- Sends minimal payload to w2x: `sObj=Expense_Report__c` and `Submitter__c`
- No Description, no Total, no Approval Status -- just the bare minimum to avoid the "ERROR creating the record" issue
- Returns the new Salesforce report ID

### 2. Update Edge Function: `submit-expense` -> `add-line-item`
- Rename/refactor to only create the child `MPM4_BASE__Milestone1_Expense__c`
- Accepts `reportId`, `amount`, `date`, `description`, `vendor`, `category`
- No longer creates the parent -- it already exists

### 3. Update UI Flow (`Capture.tsx`)
- When user navigates to `/capture`, the page first calls `create-expense-report` with the user's contact ID
- Shows a loading state while the report is created
- Once the report ID is returned, proceeds with the receipt capture and form as before
- On form submit, calls the updated `add-line-item` function with the report ID

### 4. Update `useExpenses` Hook
- Split `addExpense` into two functions: `createReport` and `addLineItem`
- `createReport` calls the new edge function
- `addLineItem` calls the updated edge function

### 5. Dashboard "New Expense" Button
- No change needed -- it still navigates to `/capture`, which handles report creation automatically

## Technical Details

**New edge function `create-expense-report/index.ts`:**
- POST body: `{ contactId: string }`
- w2x payload: `sObj=Expense_Report__c&Submitter__c={contactId}`
- Response: `{ success: true, reportId: string }`

**Updated `submit-expense/index.ts` (renamed to `add-line-item`):**
- POST body: `{ reportId, amount, date, description, vendor, category }`
- w2x payload: `sObj=MPM4_BASE__Milestone1_Expense__c&MPM4_BASE__Amount__c=...&Expense_Report__c={reportId}`
- Response: `{ success: true, lineItemId: string }`

**Updated `Capture.tsx` flow:**
1. On mount: call `create-expense-report` with `user.contactId`
2. Store `reportId` in state
3. Show receipt capture UI once report is created
4. On form submit: call `add-line-item` with `reportId` + form data

