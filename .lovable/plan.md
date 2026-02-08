

# User Authentication Implementation

## Overview
Add email-based login that validates users against your Salesforce member database, matching the authentication flow used in your other WMC apps.

## How It Will Work
1. Users see a login screen when they open the app
2. They enter their email address
3. The app calls your Salesforce API to verify they're a valid WMC member
4. If valid, they're logged in and can access all features
5. Their session persists until they log out

---

## User Experience

### Login Screen
- Clean, mobile-friendly design matching the app's fintech style
- Email input field with your WMC branding
- "Sign In" button that validates against Salesforce
- Loading state while checking credentials
- Clear error messages if email not found

### After Login
- User's email displayed in Settings page
- Logout button in Settings
- All app routes protected (redirect to login if not authenticated)

---

## Technical Implementation

### New Files

| File | Purpose |
|------|---------|
| `src/contexts/AuthContext.tsx` | React context for auth state management |
| `src/pages/Login.tsx` | Login page component |
| `src/services/authService.ts` | API call to Salesforce member validation |

### Modified Files

| File | Change |
|------|--------|
| `src/App.tsx` | Wrap app in AuthProvider, add protected routes |
| `src/pages/SettingsPage.tsx` | Show logged-in user email, add logout button |

### Auth Context (`src/contexts/AuthContext.tsx`)
- Stores current user email in state and localStorage
- Provides `login(email)`, `logout()`, and `isAuthenticated` 
- Persists session across browser refreshes
- Wraps the entire app

### Auth Service (`src/services/authService.ts`)
```
API Endpoint:
POST https://api.realintelligence.com/api/specific-wmc-member-email.py

Parameters:
- orgId: 00D5e000000HEcP
- email: (user input)
- sandbox: False

Returns: Member data if valid, error if not found
```

### Login Page (`src/pages/Login.tsx`)
- Mobile-optimized form with email input
- Calls auth service on submit
- Shows loading spinner during validation
- Displays error toast if email not recognized
- Redirects to Dashboard on success

### Protected Routes (`src/App.tsx`)
```text
Before:
  <Route path="/" element={<Dashboard />} />

After:
  <Route path="/login" element={<Login />} />
  <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
```

### Settings Update (`src/pages/SettingsPage.tsx`)
- Add user info card showing logged-in email
- Add "Sign Out" button that clears session and redirects to login

---

## Session Flow

```text
App Opens
    ↓
Check localStorage for saved session
    ↓
┌─────────────────────────────────────┐
│  Has valid session?                 │
│  YES → Show Dashboard               │
│  NO  → Show Login page              │
└─────────────────────────────────────┘
    ↓
User enters email → Call Salesforce API
    ↓
┌─────────────────────────────────────┐
│  Email found in Salesforce?         │
│  YES → Save to localStorage,        │
│        redirect to Dashboard        │
│  NO  → Show error message           │
└─────────────────────────────────────┘
```

---

## Files Summary

| File | Action |
|------|--------|
| `src/contexts/AuthContext.tsx` | Create - Auth state management |
| `src/services/authService.ts` | Create - Salesforce API integration |
| `src/pages/Login.tsx` | Create - Login page UI |
| `src/App.tsx` | Edit - Add auth provider and protected routes |
| `src/pages/SettingsPage.tsx` | Edit - Show user info and logout |

