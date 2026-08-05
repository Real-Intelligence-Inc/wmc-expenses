# Business Card Scanner → Salesforce Lead or Contact

Add a second capture flow to the app: photograph or upload a business card, let AI read it, review the details, then create a Lead (default) or a Contact under an Account in Salesforce. The card image is saved to Google Drive and linked on the record.

## User flow

1. New "Cards" tab in the bottom navigation, opening a Scan Card page.
2. Take a photo or upload an image/PDF of the card (same capture component as receipts).
3. AI extracts: first name, last name, title, company, email, phone, mobile, website, street/city/state/zip/country, plus any freeform notes printed on the card.
4. A review form shows the extracted fields, all editable, plus:
   - Record type toggle: **Lead** (pre-selected) or **Contact**.
   - A Notes field for the user to add context (where they met, follow-up).
5. When Contact is chosen, the app checks Salesforce for an existing Account matching the company name:
   - Match found → the Contact is attached to that Account, shown as "Will be added to: <Account name>".
   - No match → a new Account is created from the card's company/address/website, then the Contact under it.
6. Duplicate guard: before creating, the email is checked against existing Leads/Contacts. If a match exists the user is warned and can cancel or continue.
7. On save: card image uploads to Google Drive (same service account and per-user folder pattern as receipts), the Drive link is stored on the record, and a success toast links back to the card list.

## Screens

- **Scan Card** — capture + review form described above.
- **Cards list** — recently scanned cards from this session/user with record type badge and status, so a failed save can be retried.

## Technical notes

- New edge function `process-business-card`: same Lovable AI Gateway pattern as `process-receipt`, using `google/gemini-3-flash-preview` with a tool schema for the card fields.
- New edge function `create-salesforce-record`: posts to the existing w2x engine endpoint.
  - Lead: `sObj=Lead` with `string_` prefixed fields (LastName, FirstName, Company, Title, Email, Phone, Website, address fields, Description) and the Drive link in a URL field.
  - Contact path: `sObj=Account` first when no match, then `sObj=Contact` with `ID_AccountId` pointing at the resolved Account.
  - Form encoding `application/x-www-form-urlencoded`, 301/302 treated as success, record ID extracted from the redirect location with fallback to re-fetch, matching the existing expense-report function.
- Account/duplicate lookup: the app currently reads Salesforce through the realintelligence XML endpoints (`specific-wmc-*`), which are all email-scoped and do not support account or lead search. A lookup endpoint is needed. Two options, decided during build:
  - Ask for a new `specific-wmc-accounts.py` / `specific-wmc-contact-by-email.py` style XML endpoint from the realintelligence side (preferred, consistent with the rest of the app), or
  - Link the Salesforce connector and run SOQL queries from an edge function for lookups only.
  Until a lookup path exists, the Contact flow will require the user to type or confirm the company name and will always create a new Account, with the duplicate check disabled.
- Drive upload reuses `upload-receipt` logic; a new `upload-card` function (or a folder parameter on the existing one) writes to a "Business Cards" subfolder.
- Reused frontend pieces: `ReceiptCapture` for image/PDF input, existing auth context for the submitting user's contact ID and name, existing form and card styling.
