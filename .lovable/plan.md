

## Remove Unused Settings Cards

The three settings cards -- Google Drive, Salesforce, and Google Cloud Vision -- are not used by the application. Here is why:

- **Google Drive**: Receipt uploads go through a backend function using a service account key stored securely on the server. The folder URL in settings is never read by any upload logic.
- **Salesforce**: The w2x endpoint URL is hardcoded in the backend function. The "SFDC Endpoint URL" field is never used.
- **Google Cloud Vision**: Receipt OCR also runs through a backend function. This API key field is never referenced.

### What will change

Remove all three cards, the associated state variables, the localStorage read/write logic, and the "Save Settings" button from the Settings page. The page will keep:

- The **User Guide** card
- The **Account** card (with sign-out)

### Technical details

**File: `src/pages/SettingsPage.tsx`**
- Remove imports: `FolderOpen`, `Globe`, `ExternalLink`, `Input`, `Label`
- Remove state: `driveFolder`, `sfEndpoint`, `apiKey`
- Remove `handleSave` function and the `useEffect` that loads from localStorage
- Remove the three Card sections (Google Drive, Salesforce, Google Cloud Vision)
- Remove the "Save Settings" Button

