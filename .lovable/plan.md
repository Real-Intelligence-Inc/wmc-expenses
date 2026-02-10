

## Fetch Real Expense Reports and Line Items from Salesforce

### Overview
Replace mock data with live data from two Salesforce API endpoints. The app will display **Expense Reports** (parent records) as the primary view, each expandable to show its child **Line Items**.

### Data Model

**Parent -- Expense Report** (`expensereport` XML):
| XML Field | App Field | Notes |
|-----------|-----------|-------|
| `id` | `id` | Salesforce record ID |
| `name` | `name` | e.g. "ER-00013" |
| `approval_status` | `status` | Map to pending/approved/rejected/reimbursed |
| `total_expense` | `amount` | Total for the report |
| `description` | `description` | Report-level description |
| `created_date` | `date` | When it was created |
| `reimbursement_method` | `reimbursementMethod` | e.g. "Zelle" |

**Child -- Line Item** (`expense` XML):
| XML Field | App Field | Notes |
|-----------|-----------|-------|
| `id` | `id` | Line item Salesforce ID |
| `amount` | `amount` | Individual line amount |
| `date_incurred` | `date` | When expense occurred |
| `description` | `description` | Used as vendor/display name |
| `url_to_receipt` | `receiptUrl` | Google Drive link |
| `expense_report_id` | `reportId` | Links to parent |

**Status Mapping** (from `approval_status`):
- "Submitted" / "Pending" -> `pending`
- "Approved" -> `approved`  
- "Reimbersed" (note: typo in API) / "Reimbursed" -> `reimbursed` (new status)
- "Rejected" / "Denied" -> `rejected`
- Anything else -> `pending`

### Files to Create/Modify

**1. New: `src/services/expenseService.ts`**
- `fetchExpenseReports(email: string)` -- calls the parent endpoint, parses XML, returns `ExpenseReport[]`
- `fetchExpenseLineItems(email: string)` -- calls the line items endpoint, parses XML, returns `ExpenseLineItem[]`
- `fetchAllExpenseData(email: string)` -- calls both, groups line items under their parent reports by `expense_report_id`
- Uses `DOMParser` (same pattern as `authService.ts`)

**2. Update: `src/components/ExpenseCard.tsx`**
- Update `Expense` interface to become `ExpenseReport` with new fields: `name`, `reimbursementMethod`, `lineItems[]`, and `status` expanded to include `"reimbursed"`
- Add a `reimbursed` entry to `statusConfig` (green/teal styling)
- Make card expandable (accordion-style) -- clicking shows child line items with their descriptions, amounts, dates, and receipt links

**3. Update: `src/hooks/useExpenses.ts`**
- Remove all mock data
- Accept `email` parameter from AuthContext
- Use `useEffect` to call `fetchAllExpenseData(email)` on mount
- Add `isLoading` and `error` states
- Keep `addExpense` for new submissions (prepend to list)
- Recalculate totals from real data, adding `totalReimbursed`

**4. Update: `src/pages/Dashboard.tsx`**
- Get `user` from `useAuth()`, pass `user.email` to `useExpenses(email)`
- Add loading skeleton while fetching
- Update summary cards: show Pending, Approved, and Reimbursed totals
- Greet user by first name: "Good morning, {user.firstName}"

**5. Update: `src/pages/Expenses.tsx`**
- Get `user` from `useAuth()`, pass `user.email` to `useExpenses(email)`
- Add loading state
- Add "Reimbursed" tab alongside existing tabs
- Filter works on the parent report status

### Technical Details

**API Endpoints:**
```
GET https://api.realintelligence.com/api/specific-wmc-expense-reports-email.py
  ?orgId=00D5e000000HEcP&email={email}&sandbox=False

GET https://api.realintelligence.com/api/specific-wmc-expenses-email.py
  ?orgId=00D5e000000HEcP&email={email}&sandbox=False
```

**Expandable Card UI:**
Each ExpenseReport card shows the report name, total amount, status, and date. Tapping expands it using the existing Accordion component to reveal the child line items. Each line item row shows: description, amount, date, and a receipt link icon (opens Google Drive URL in new tab).

**Parallel Fetching:**
Both endpoints are called simultaneously with `Promise.all` for faster loading.

