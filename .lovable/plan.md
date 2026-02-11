

# Fix Expense Report Creation and Use Existing Reports

## Root Cause Found
The `create-expense-report` edge function uses the wrong field name: `Submitter__c` instead of `ID_Submitter__c`. The working HTML form you shared confirms the correct field name. The form also includes a `retURL` parameter.

## Changes

### 1. Fix `create-expense-report` edge function
- Change `Submitter__c` to `ID_Submitter__c`
- Add `retURL` parameter (required by the w2x engine)
- This should fix the "ERROR creating the record!" failure

### 2. Update `Capture.tsx` -- use existing pending reports first
- On mount, fetch the user's expenses via `useExpenses(user.email)`
- Filter for reports with `"pending"` status (non-submitted)
- If one pending report exists: auto-select it, skip creation
- If multiple: show a dropdown to pick one
- If none: auto-create a new report (now that the field name is fixed)
- Receipt capture UI only enabled once a report is selected

### 3. Minor update to `useExpenses` hook
- Accept email as parameter to fetch existing expenses on the Capture page
- No structural changes needed -- `createReport` and `addLineItem` stay as-is

## Technical Details

**Edge function fix (`create-expense-report/index.ts`):**
```
// Before (broken)
form.append("Submitter__c", contactId);

// After (fixed)
form.append("retURL", "https://worldmotoclash.com");
form.append("ID_Submitter__c", contactId);
```

**Capture.tsx revised flow:**
1. Fetch expenses with `useExpenses(user.email)`
2. Filter: `expenses.filter(e => e.status === "pending")`
3. If pending reports found: auto-select (or show picker if multiple)
4. If none found: call `createReport(user.contactId)` as fallback
5. Once `reportId` is set, show receipt capture and form
6. On submit: call `addLineItem` with selected report ID

**Files to modify:**
- `supabase/functions/create-expense-report/index.ts` -- fix field name and add retURL
- `src/pages/Capture.tsx` -- add report lookup logic with pending filter and selector UI
