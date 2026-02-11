

# Fix Field Names, Add Required Task Selector, Update Return URL

## Problem
Three issues need fixing:
1. The return URL in both edge functions points to `worldmotoclash.com` instead of `wmc-expenses.lovable.app`
2. The `add-line-item` edge function uses wrong Salesforce field names (based on the working HTML form you shared)
3. Every line item requires a Project Task (`MPM4_BASE__Project_Task__c`) -- this field is missing entirely

## Changes

### 1. Fix field names in `add-line-item` edge function
Based on the working HTML form:
- `Expense_Report__c` changes to `ID_Expense_Report__c`
- `MPM4_BASE__Amount__c` changes to `string_MPM4_BASE__Amount__c`
- Add `MPM4_BASE__Project_Task__c` field (task ID)
- Update `retURL` to `https://wmc-expenses.lovable.app/`

### 2. Update `create-expense-report` edge function
- Update `retURL` to `https://wmc-expenses.lovable.app/`

### 3. Add task fetching service
Create a new service/function to fetch tasks from the Salesforce API:
- Endpoint: `https://api.realintelligence.com/api/specific-wmc-tasks-email.py`
- Parse the XML response to extract task `id`, `name`, `project_name`
- Group tasks by project for a cleaner UI

### 4. Add task selector to `ExpenseForm`
- Add a required `taskId` field to the expense form schema
- Add a `Select` dropdown that shows tasks grouped by project name
- Format: "Project Name > Task Name"
- Make it a required field (validation via zod)

### 5. Update `useExpenses` hook
- Pass `taskId` through `addLineItem` to the edge function

## Technical Details

**Edge function field mapping (`add-line-item`):**
```
retURL           -> https://wmc-expenses.lovable.app/
sObj             -> MPM4_BASE__Milestone1_Expense__c  (unchanged)
ID_Expense_Report__c  -> reportId  (was Expense_Report__c)
string_MPM4_BASE__Amount__c -> amount (was MPM4_BASE__Amount__c)
MPM4_BASE__Date_Incurred__c -> date   (unchanged)
MPM4_BASE__Description__c   -> description (unchanged)
MPM4_BASE__Project_Task__c  -> taskId (NEW required field)
```

**Edge function retURL (`create-expense-report`):**
```
retURL -> https://wmc-expenses.lovable.app/
```

**New file: `src/services/taskService.ts`**
- Fetches and parses the tasks XML API
- Returns array of `{ id, name, projectName }` objects

**Updated `ExpenseForm.tsx`:**
- New required `taskId` field in the zod schema
- New `Select` component showing tasks grouped by project
- Tasks fetched on mount using the user's email

**Files to create:**
- `src/services/taskService.ts`

**Files to modify:**
- `supabase/functions/add-line-item/index.ts` -- fix field names, add taskId, update retURL
- `supabase/functions/create-expense-report/index.ts` -- update retURL
- `src/components/ExpenseForm.tsx` -- add task selector (required)
- `src/hooks/useExpenses.ts` -- pass taskId to edge function
- `src/pages/Capture.tsx` -- fetch tasks, pass to form
