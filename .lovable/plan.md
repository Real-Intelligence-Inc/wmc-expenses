

## Display Report Description on Expense Cards

The description field (e.g., "Synthflow for AI Voices Assistant - Phone #") is already fetched from the API and stored in the data model, but the ExpenseCard component never shows it.

### What will change

**File: `src/components/ExpenseCard.tsx`**

Add a single line below the report name (e.g., "ER-00013") to display the description when one exists. It will appear as small muted text, truncated if too long.

### Technical details

In `ExpenseCard.tsx` around line 96, insert after the report name `<p>`:

```tsx
{expense.description && (
  <p className="text-xs text-muted-foreground truncate">{expense.description}</p>
)}
```

This renders between the report name and date, keeping the card compact.

