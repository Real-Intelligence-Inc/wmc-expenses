# Business Card Capture Label

Update the shared receipt capture component so the camera action displays “Capture Card” when used from the business-card flow, while preserving the existing “Camera” label for expense receipt capture.

## Technical details

- Add an optional label prop to `ReceiptCapture` with the current camera label as the default.
- Pass `Capture Card` from the Cards page only.
- Leave the camera behavior, upload action, and receipt capture UI unchanged.
- Verify the business-card page shows the new label and the expense capture page still shows “Camera”.

&nbsp;

This should not change...

# **Capture Receipt**

Take a photo or upload an image/PDF

**Expense Report**

No open expense reports found. Create one to get started.

0/255

**Create Report**

&nbsp;

This is what needs to change..

# **Scan Business Card**

Capture a card to create a lead or contact in Salesforce

**Capture Receipt**

Take a photo or upload an image/PDF

**CameraUpload**

&nbsp;

&nbsp;