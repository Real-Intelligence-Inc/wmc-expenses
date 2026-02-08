
# Submit Expense to Google Drive & Salesforce

## Overview
When the user clicks "Submit Expense", the app will:
1. Upload the receipt file to the user's personal folder in Google Drive
2. Create an `Expense_Report__c` record in Salesforce via the w2x endpoint
3. Show success/error feedback

## Prerequisites Needed

### Google Drive Connector
The Google Drive connector needs to be connected to enable folder listing and file uploads. This will provide the necessary credentials for the backend function to access the shared parent folder.

## Architecture

```text
+------------------+     +-------------------+     +------------------+
|  Submit Button   | --> |  Edge Function    | --> |  Google Drive    |
|  (with receipt)  |     |  submit-expense   |     |  User Folder     |
+------------------+     +-------------------+     +------------------+
                                  |
                                  v
                         +------------------------+
                         |  Salesforce w2x API    |
                         |  Expense_Report__c     |
                         +------------------------+
```

## Changes Required

### 1. Connect Google Drive
First, we need to connect the Google Drive connector to enable file uploads to the user's folder.

### 2. Create New Edge Function
**File:** `supabase/functions/submit-expense/index.ts`

This function will:
- Accept the receipt file (base64), expense data, and user info
- Find the user's folder in Google Drive by matching their name
- Upload the receipt to that folder
- Create an `Expense_Report__c` record in Salesforce

**Salesforce Record Mapping:**
| Expense Form Field | Salesforce API Name | Value |
|-------------------|---------------------|-------|
| Submitter | `Submitter__c` | User's Contact ID from auth |
| Total Amount | `Total_Expense__c` | Form amount |
| Description | `Description__c` | Vendor + category + notes |
| Approval Status | `Approval_Status__c` | "Submitted" (initial) |

**w2x Endpoint Structure:**
```
POST https://realintelligence.com/customers/expos/00D5e000000HEcP/exhibitors/engine/w2x-engine.php

Body (form-encoded):
- sObj: Expense_Report__c
- Submitter__c: <contactId>
- Total_Expense__c: <amount>
- Description__c: <description>
```

### 3. Update Capture Page
**File:** `src/pages/Capture.tsx`

- Pass the receipt file to the submit function
- Include user's contact ID from auth context
- Call the new `submit-expense` edge function

### 4. Update useExpenses Hook
**File:** `src/hooks/useExpenses.ts`

- Modify `addExpense` to accept file data and user info
- Call the edge function instead of mocking

### 5. Update Supabase Config
**File:** `supabase/config.toml`

- Add the new `submit-expense` function

## Technical Details

**Google Drive Folder Structure:**
```
Parent Folder (1vN-L8SDe8dSW2uwlYv_trLLU4gKHbDfS)
├── Steve Kompolt/         <- matches user.name
│   └── receipts/
├── John Smith/
│   └── receipts/
└── ...
```

**Folder Matching Logic:**
1. List subfolders in the parent directory
2. Find folder where name matches `user.name` (case-insensitive)
3. Create a "receipts" subfolder if needed
4. Upload file with timestamp-based name

**User Info from Auth Context:**
```typescript
const { user } = useAuth();
// user.contactId = "003..." (Salesforce Contact ID)
// user.name = "Steve Kompolt" (for folder matching)
```

## Implementation Steps

1. **Connect Google Drive** - Enable the connector for folder access
2. **Create submit-expense function** - Handle Drive upload + Salesforce creation
3. **Update Capture page** - Wire up the new submission flow
4. **Test end-to-end** - Verify file uploads and Salesforce record creation

## Files to Create/Modify
1. **Create:** `supabase/functions/submit-expense/index.ts`
2. **Modify:** `supabase/config.toml` - Add function config
3. **Modify:** `src/pages/Capture.tsx` - Pass file + user data on submit
4. **Modify:** `src/hooks/useExpenses.ts` - Call edge function

## Error Handling
- **Folder not found**: "Could not find your expense folder. Please contact support."
- **Drive upload failed**: "Failed to upload receipt. Please try again."
- **Salesforce error**: "Failed to create expense report. Please try again."
- **Network issues**: Generic retry message
