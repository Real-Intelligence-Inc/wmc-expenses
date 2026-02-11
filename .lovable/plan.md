

# Fix Date Format for Salesforce Submission

## Problem
The Salesforce w2x engine rejects the date `2026-02-05` because it expects `MM/DD/YYYY` format, not `YYYY-MM-DD`. This is the only thing blocking line item creation right now.

## What's Working vs What's Not
- **Google Drive upload**: Not yet wired into the submission flow (separate issue for later)
- **Salesforce record creation**: Failing due to date format mismatch -- this is the fix

## Change

### Fix date format in `add-line-item` edge function

In `supabase/functions/add-line-item/index.ts`, convert the ISO date to `MM/DD/YYYY` before sending:

```
// Before
form.append("string_MPM4_BASE__Date_Incurred__c", date);

// After -- convert YYYY-MM-DD to MM/DD/YYYY
const [y, m, d] = date.split("-");
const sfDate = `${m}/${d}/${y}`;
form.append("string_MPM4_BASE__Date_Incurred__c", sfDate);
```

**Files to modify:**
- `supabase/functions/add-line-item/index.ts` -- one small date conversion (3 lines)
