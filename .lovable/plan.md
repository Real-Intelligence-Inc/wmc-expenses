

## Show Description Field Immediately (No Toggle)

When the user clicks "Create New Report", the description textarea should appear right away without requiring an extra click. Currently there are two places with a toggle pattern (`showNewReportForm` state) -- both will be simplified.

### What will change

Remove the `showNewReportForm` toggle state entirely. Instead:

- **When no pending reports exist**: Show the description textarea and "Create" button directly (no intermediate "Create New Report" button).
- **When pending reports exist**: Keep the "Create New Report" button, but when clicked, it shows the description field inline. This part still needs the toggle since the user may want to use an existing report instead.

Actually, re-reading the request -- "the description should be shown without having to toggle" -- this means whenever the create-new flow is relevant, the textarea should be visible immediately. The simplest approach:

- **No pending reports**: Show the textarea directly, no toggle needed.
- **Pending reports exist**: The "Create New Report" button still toggles to show the form (since the user may not want to create a new one). This toggle is reasonable because the primary action is selecting an existing report.

### Technical details

**File: `src/pages/Capture.tsx`**

In the "no pending reports" branch (lines 200-242), remove the `showNewReportForm` conditional and always render the textarea + Create button directly. Remove the "Create New Report" button and the Cancel button in that branch. The `showNewReportForm` state is kept only for the "has pending reports" branch where a toggle is appropriate.

