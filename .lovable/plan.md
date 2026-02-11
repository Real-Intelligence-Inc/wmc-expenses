

# Fix Delete Line Item - Wrong Form Field

## Problem
The delete edge function sends `_delete=1` to the w2x engine, but the engine expects `action=delete`. This causes the engine to misinterpret the request (it tries to create/update instead), resulting in the "ERROR creating the record!" response seen in the logs.

## Fix
In `supabase/functions/delete-line-item/index.ts`, replace:
```
form.append("_delete", "1");
```
with:
```
form.append("action", "delete");
```

Also remove the `sObj` field since the HTML form example doesn't include it -- the `Id` alone identifies the record.

## File Changed
- `supabase/functions/delete-line-item/index.ts` (line 25: swap `_delete` for `action`, line 23: remove `sObj`)
- Redeploy the edge function

