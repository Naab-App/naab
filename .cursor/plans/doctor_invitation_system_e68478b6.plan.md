---
name: Doctor Invitation System
overview: Build a sophisticated doctor invitation system using Better Auth's organization plugin, spanning both frontend and backend. The system enables clinic owners to invite doctors via email, with the invited doctors seeing invitation links that guide them through accepting and joining clinics.
todos:
  - id: be-fix-url
    content: Fix invitation email URL in backend auth-organization.ts to point to frontend
    status: pending
  - id: fe-invitation-route
    content: Create /invitation/{invitationId} route, page, hook, and components
    status: pending
  - id: fe-invitation-dialogs
    content: Create success and mismatch dialogs for invitation acceptance
    status: pending
  - id: fe-dentists-pending-tab
    content: Add 'Pending Invitations' tab to dentists table with invitation data
    status: pending
  - id: fe-add-dentist-errors
    content: Update add-dentist-dialog to handle already-invited and already-member errors
    status: pending
  - id: fe-auth-invitation-flow
    content: Update sign-in/sign-up hooks to handle invitationId search param and auto-accept
    status: pending
  - id: fe-skip-create-clinic
    content: Skip create-clinic page when user has pending invitation to accept
    status: pending
  - id: fe-i18n-keys
    content: Add all required i18n keys to en.json and ar.json
    status: pending
isProject: false
---

# Doctor Invitation System Implementation Plan

## Architecture Overview

```mermaid
sequenceDiagram
    participant Owner as Clinic Owner
    participant FE as Frontend
    participant BE as Backend
    participant Email as Email Service
    participant Doctor as Invited Doctor

    Owner->>FE: Invite doctor (email)
    FE->>BE: POST /organization/invite-member
    BE->>Email: Send invitation email
    BE-->>FE: Invitation created
    FE->>FE: Show in "Pending" tab

    Email->>Doctor: Click invitation link
    Doctor->>FE: Navigate to /invitation/{id}

    alt Not logged in
        FE->>FE: Redirect to /sign-in?invitationId={id}
        Doctor->>FE: Sign in / Sign up
        FE->>BE: Validate invitation email match
    else Logged in - email matches
        FE->>BE: Accept invitation
        BE-->>FE: Success + organization data
        FE->>FE: Show success dialog, add clinic to list
    else Logged in - email mismatch
        FE->>FE: Show mismatch dialog with logout option
    end
```

---

## Backend Changes (dms-be)

### 1. Fix Invitation Email URL

**File**: [`src/config/auth-organization.ts`](src/config/auth-organization.ts)

Change the invitation URL from backend to frontend:

```ts
// Current (line 22)
const inviteUrl = `${env.BETTER_AUTH_URL}/accept-invitation/${data.id}`;

// Change to
const inviteUrl = `${env.CORS_ORIGIN}/invitation/${data.id}`;
```

### 2. Add Environment Variable (if needed)

Ensure `CORS_ORIGIN` points to frontend URL (e.g., `http://localhost:3000`).

---

## Frontend Changes (dms-fe)

### 1. New Route: `/invitation/{invitationId}`

**Files to create**:

- `src/routes/invitation.$invitationId.tsx` - Route definition
- `src/pages/invitation.tsx` - Page component
- `src/hooks/pages/invitation.ts` - Page hook
- `src/components/pages/invitation/` - UI components

**Flow logic**:

1. If not logged in: redirect to `/sign-in?invitationId={invitationId}`
2. If logged in: fetch invitation details via `GET /organization/get-invitation?id={invitationId}`
3. Compare logged-in user's email with invitation email
4. Show appropriate dialog (success or mismatch)

### 2. Update Add Dentist Dialog

**File**: [`src/components/pages/_app/dentists/dentists-table/add-dentist-dialog.tsx`](src/components/pages/_app/dentists/dentists-table/add-dentist-dialog.tsx)

Add error handling for:

- Already invited (show "Resend invitation?" option)
- Already a member (show error message)
- Invalid email format

**File**: [`src/hooks/pages/_app/dentists/add-dentist-dialog.ts`](src/hooks/pages/_app/dentists/add-dentist-dialog.ts)

Handle mutation errors with specific error codes.

### 3. Update Dentists Table with Pending Tab

**File**: [`src/hooks/pages/_app/dentists.tsx`](src/hooks/pages/_app/dentists.tsx)

Changes:

- Add new tab: "Pending Invitations"
- Fetch invitations via `clinics.useListClinicInvitations()`
- Map pending invitations to table rows with:
  - Name: "طبيب مدعو 1", "طبيب مدعو 2", etc. (Arabic) / "Invited Doctor 1" (English)
  - Status: "Pending" or "Expired" badge
  - Actions: Cancel, Resend (for expired)

**Tab structure**:

- All Dentists
- Full-Time
- Part-Time
- **Pending Invitations** (new)

### 4. Create Invitation Page Components

**Success Dialog** (when email matches):

- Show clinic name and success message
- "Continue to Dashboard" button
- Optimistically add clinic to `switch-clinic-modal` list

**Mismatch Dialog** (when email doesn't match):

- Show which email was invited
- "Log out and use correct account" button
- "Cancel" button to go back

### 5. Update Auth Flow for Invitations

**Files to update**:

- `src/routes/_auth/sign-in.tsx` - Accept `invitationId` search param
- `src/routes/_auth/sign-up.tsx` - Accept `invitationId` search param
- `src/hooks/pages/_auth/sign-in.ts` - Handle post-login invitation acceptance
- `src/hooks/pages/_auth/sign-up.ts` - Handle post-signup invitation acceptance
- `src/hooks/pages/_auth/create-clinic.ts` - Skip if user has pending invitation

**Sign-in/Sign-up flow with invitationId**:

1. Store `invitationId` in URL search params
2. After successful auth, check if `invitationId` exists
3. Validate invitation email matches user email
4. If matches: auto-accept and redirect to `/dashboard`
5. If matches: skip `/create-clinic` route (user joins invited clinic instead)

### 6. Update Clinic List (Optimistic Update)

**File**: [`src/api/clinics/cache-utils.ts`](src/api/clinics/cache-utils.ts)

Ensure `acceptClinicInvitationFn` invalidates:

- `clinicsKeys.list()` - to refresh clinic list
- `clinicsKeys.active` - to set new active clinic

### 7. Add i18n Keys

**Files**:

- `src/integrations/i18n/locales/en.json`
- `src/integrations/i18n/locales/ar.json`

New keys needed:

```json
{
  "invitation": {
    "pageTitle": "Clinic Invitation",
    "loading": "Loading invitation...",
    "notFound": "Invitation not found or expired",
    "success": {
      "title": "You've been invited!",
      "description": "You've been invited to join {{clinicName}}",
      "accept": "Accept & Join Clinic",
      "continueButton": "Continue to Dashboard"
    },
    "mismatch": {
      "title": "Email Mismatch",
      "description": "This invitation was sent to {{invitedEmail}}, but you're logged in as {{currentEmail}}",
      "logoutButton": "Log out & use correct account",
      "cancelButton": "Cancel"
    },
    "expired": {
      "title": "Invitation Expired",
      "description": "This invitation has expired. Please contact the clinic owner for a new invitation."
    }
  },
  "dentists": {
    "tabs": {
      "pending": "Pending Invitations"
    },
    "status": {
      "pending": "Pending",
      "expired": "Expired"
    },
    "pendingName": "Invited Doctor {{number}}",
    "actions": {
      "cancelInvitation": "Cancel Invitation",
      "resendInvitation": "Resend Invitation"
    },
    "addDentistDialog": {
      "errors": {
        "alreadyInvited": "This email has already been invited",
        "alreadyMember": "This user is already a member of your clinic"
      },
      "resendPrompt": "Would you like to resend the invitation?"
    }
  }
}
```

---

## File Structure Summary

### New Files (Frontend)

```
src/
├── routes/
│   └── invitation.$invitationId.tsx
├── pages/
│   └── invitation.tsx
├── hooks/pages/
│   └── invitation.ts
├── components/pages/invitation/
│   ├── index.ts
│   ├── invitation-success-dialog.tsx
│   ├── invitation-mismatch-dialog.tsx
│   └── invitation-loading.tsx
└── schemas/routes/
    └── invitation.ts
```

### Modified Files (Frontend)

- `src/hooks/pages/_app/dentists.tsx` - Add pending tab + invitations data
- `src/hooks/pages/_app/dentists/add-dentist-dialog.ts` - Error handling
- `src/components/pages/_app/dentists/dentists-table/add-dentist-dialog.tsx` - UI updates
- `src/hooks/pages/_auth/sign-in.ts` - Handle invitationId
- `src/hooks/pages/_auth/sign-up.ts` - Handle invitationId
- `src/routes/_auth/sign-in.tsx` - Search param schema
- `src/routes/_auth/sign-up.tsx` - Search param schema
- `src/integrations/i18n/locales/en.json` - i18n keys
- `src/integrations/i18n/locales/ar.json` - i18n keys

### Modified Files (Backend)

- `src/config/auth-organization.ts` - Fix invitation URL

---

## Key Better Auth Integration Points

Using existing Better Auth organization plugin endpoints:

- `POST /organization/invite-member` - Send invitation
- `POST /organization/accept-invitation` - Accept invitation
- `POST /organization/reject-invitation` - Reject invitation
- `POST /organization/cancel-invitation` - Cancel invitation (admin)
- `GET /organization/get-invitation?id={id}` - Get invitation details
- `GET /organization/list-invitations` - List clinic's invitations

All these are already mapped in [`src/api/clinics/requests.ts`](src/api/clinics/requests.ts).
Keep in mind you can do "bun typegen" on the front-end to genreate the new backend types after editing, and then access them through the frontend api.ts
