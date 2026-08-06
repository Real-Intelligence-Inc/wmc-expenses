# Multi-card scanning and correct scan labels

## What changes

1. **One photo, many cards** — when an uploaded image (or PDF) contains several business cards, the app extracts each card separately and lets you create a record for every one of them.
2. **Correct scanning labels** — the business card page shows "Scanning business card…" (currently "Scanning card…"), and the receipt page keeps "Scanning receipt…".

## How multi-card review works

- After scanning, the app shows a list of every card it found ("3 cards found").
- Each card gets its own review panel: editable fields, notes, Lead/Contact choice, and its own Salesforce email/phone match check.
- Each card is saved individually with its own Create/Link button; saved cards are marked done and move into "Recently scanned".
- A "Create all remaining leads" action saves every unsaved card in one pass, reporting how many succeeded.
- Single-card uploads behave exactly as today (one review form, auto-expanded).

## Technical details

- `process-business-card` edge function: change the tool schema to return `cards: [ { ...existing fields } ]` and instruct the model to emit one entry per distinct card visible in the image, ignoring blank/unreadable ones. Response becomes `{ cards: [...] }`; keep a fallback that wraps a single legacy object in an array.
- `businessCardService.extractBusinessCard` → `extractBusinessCards(fileData, mimeType): Promise<BusinessCardData[]>`, normalising each entry against `emptyCard`.
- `src/pages/Cards.tsx`: replace the single `card` state with an array of draft entries (`{ id, card, recordType, matches, selectedMatchId, status }`). Extract the existing review form into a `CardDraftForm` component rendered per draft (accordion-style, expanded when there is only one). Run `findSalesforceMatches` per draft. Save handler operates on a single draft id; add a bulk save loop for remaining drafts.
- The shared card image is uploaded once and its Drive link reused for every record created from that image.
- `processingLabel="Scanning business card…"` on the Cards page; `ReceiptCapture` default stays "Scanning receipt…".
