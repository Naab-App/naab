---
name: User Permission Management
overview: Create a user-specific permission management system with a new staff detail page featuring a two-column layout (staff list + permission editor), backend support for member-level permission overrides, and full API integration between frontend and backend.
todos:
  - id: be-schema
    content: "Backend: Create member_permission table schema and migration"
    status: completed
  - id: be-service
    content: "Backend: Implement permission service methods (getGrouped, getMember, setMember, resetMember)"
    status: completed
  - id: be-routes
    content: "Backend: Add OpenAPI route definitions and route handlers"
    status: completed
  - id: be-permission-logic
    content: "Backend: Update getUserPermissions() to check member-specific overrides"
    status: completed
  - id: fe-api
    content: "Frontend: Create member-permissions API domain (types, keys, requests, hooks)"
    status: completed
  - id: fe-route
    content: "Frontend: Create /staff/$memberId route with loader"
    status: completed
  - id: fe-components
    content: "Frontend: Build staff-detail page components (staff list panel, permission panel, etc.)"
    status: completed
  - id: fe-hooks
    content: "Frontend: Create hooks for staff-detail page logic"
    status: completed
  - id: fe-navigation
    content: "Frontend: Update staff table to navigate to detail page instead of dialog"
    status: completed
  - id: fe-i18n
    content: "Frontend: Add translation keys for permission labels (en.json, ar.json)"
    status: completed
  - id: todo-1769788035478-6r35p2os1
    content: Make sure the code you've created has no bugs and looks like the rest of the system.
    status: pending
  - id: todo-1769788042705-h8o5e8kzt
    content: Look at the code you generated, and make sure it's absolutely professional.
    status: pending
  - id: todo-1769788046396-o5alosji2
    content: Don't stop until you're sure 100% that this is working
    status: pending
isProject: false
---

# User-Specific Permission Management System

## Overview

Build a comprehensive permission management page that allows admins to customize individual staff member permissions. User-specific permissions will completely override role defaults when set.

---

## Backend Changes (dms-be)

### 1. Database Schema

Create new `member_permission` table in `src/db/schema/rbac.schema.ts`:

```typescript
export const memberPermission = pgTable(
  'member_permission',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    memberId: text('member_id').notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    permissionId: text('permission_id').notNull()
      .references(() => permission.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (table) => [
    unique('member_permission_unique').on(table.memberId, table.permissionId),
    index('member_permission_member_idx').on(table.memberId),
  ]
);
```

Also add a boolean flag `hasCustomPermissions` to the member table or track via presence in member_permission.

### 2. New API Endpoints

Add to `src/api/v1/roles/`:


| Endpoint                                | Method | Purpose                                                              |
| --------------------------------------- | ------ | -------------------------------------------------------------------- |
| `/roles/permissions/grouped`            | GET    | Returns all permissions grouped by resource (source of truth for UI) |
| `/roles/members/{memberId}/permissions` | GET    | Get member's effective permissions + custom override status          |
| `/roles/members/{memberId}/permissions` | PUT    | Set member-specific permissions (full replace)                       |
| `/roles/members/{memberId}/permissions` | DELETE | Reset to role defaults (remove all overrides)                        |


### 3. Response Structures

**GET /roles/permissions/grouped** response:

```typescript
{
  groups: [
    {
      resource: "patients",
      resourceLabel: "patients", // frontend translates
      permissions: [
        { id: "uuid", name: "patients:create", action: "create" },
        { id: "uuid", name: "patients:read", action: "read" },
        // ...
      ]
    },
    // ... other resources
  ]
}
```

**GET /roles/members/{memberId}/permissions** response:

```typescript
{
  memberId: string,
  role: string,
  hasCustomPermissions: boolean,
  permissions: string[], // effective permission names
  rolePermissions: string[], // what the role would give
}
```

### 4. Permission Logic Update

Modify `getUserPermissions()` in `src/lib/rbac/permissions.ts`:

1. First check if member has custom permissions in `member_permission` table
2. If yes, return those permissions (full replace)
3. If no, return role-based permissions as before
4. Owner still gets wildcard `*` regardless

### 5. Files to Create/Modify

- Create: `src/db/schema/member-permission.schema.ts` (or add to rbac.schema.ts)
- Create: `src/db/migrations/XXXX_add_member_permissions.sql`
- Modify: `src/api/v1/roles/roles.schema.ts` - add new schemas
- Modify: `src/api/v1/roles/roles.service.ts` - add new methods
- Modify: `src/api/v1/roles/roles.routes.ts` - add new routes
- Modify: `src/api/v1/roles/roles.openapi.ts` - add route definitions
- Modify: `src/lib/rbac/permissions.ts` - update permission loading
- Modify: `src/db/schema/index.ts` - export new table

---

## Frontend Changes (dms-fe)

### 1. Routing

Create new route at `src/routes/_app/staff/$memberId.tsx`:

- File-based route parameter: `$memberId`
- Loader prefetches member permissions and staff list
- Redirects to `/staff` if memberId not provided

Modify `src/routes/_app/staff.tsx`:

- Remove `memberId` from search schema
- Update row click to navigate to `/staff/{memberId}` instead of opening dialog

### 2. Page Structure

Create `src/pages/_app/staff-detail.tsx`:

```
+----------------------------------+
|        Staff Permissions         |
+----------+----------------------+
|          |                      |
| Staff    |  Member Header       |
| List     |  [Avatar] Name       |
| (search) |  Role • Title        |
|          |  [Restore] [Profile] |
|  ○ User1 +----------------------+
|  ● User2 |                      |
|  ○ User3 |  Permission Groups   |
|  ○ User4 |  ┌────────────────┐  |
|          |  │ Patients       │  |
|          |  │ ☑ read ☑ create│  |
|          |  │ ☐ update ☐ del │  |
|          |  └────────────────┘  |
|          |  ┌────────────────┐  |
|          |  │ Appointments   │  |
|          |  │ ...            │  |
+----------+----------------------+
```

### 3. Component Structure

```
src/components/pages/_app/staff-detail/
├── index.ts
├── staff-detail.tsx           # Main page wrapper
├── staff-list-panel.tsx       # Left column: searchable staff list
├── staff-list-item.tsx        # Individual staff item in list
├── permission-panel.tsx       # Right column: permission editor
├── permission-header.tsx      # Member info + action buttons
├── permission-group.tsx       # Single resource group (patients, etc.)
└── permission-checkbox.tsx    # Individual permission toggle
```

### 4. Hook Structure

```
src/hooks/pages/_app/staff-detail/
├── index.ts
├── staff-detail.ts            # Main hook coordinating state
├── permission-panel.ts        # Handles permission mutations
└── staff-list-panel.ts        # Handles search/filter
```

### 5. API Integration

Create `src/api/member-permissions/`:

```
src/api/member-permissions/
├── index.ts
├── keys.ts                    # Query keys
├── types.ts                   # TypeScript types
├── requests.ts                # API request functions
├── query-options.ts           # Query options for loaders
├── hooks.ts                   # React Query hooks
└── cache-utils.ts             # Cache invalidation
```

**Hooks to create:**

- `useGetPermissionsGrouped()` - Fetch all permissions grouped
- `useGetMemberPermissions(memberId)` - Fetch member's permissions
- `useSetMemberPermissions()` - Update member permissions
- `useResetMemberPermissions()` - Reset to role defaults

### 6. UI Design (matching image reference)

**Left Panel:**

- Search input at top
- Scrollable list of staff members
- Each item: Avatar, Name, Role badge(s)
- Selected item highlighted with accent color
- Click navigates to that member's permissions

**Right Panel - Header:**

- Large avatar (48-64px)
- Name with role badges
- Job title and organization name
- "Restore role defaults" button (outline, destructive variant)
- "View profile" button (outline)

**Right Panel - Permission Groups:**

- Group header: Resource name (translated) with icon
- Columns: Based on available actions for that resource
  - Standard: VIEW (read), CREATE, EDIT (update), DELETE
  - Special: ISSUE, CANCEL, MANAGE (for invoices/subscription)
- Rows: Sub-resources or single row per resource
- Checkboxes with "Yes"/"No" labels

**Permission Table Structure:**


| Resource     | VIEW  | CREATE | EDIT  | DELETE | Special          |
| ------------ | ----- | ------ | ----- | ------ | ---------------- |
| Patients     | ☑ Yes | ☑ Yes  | ☐ No  | ☐ No   | -                |
| Appointments | ☑ Yes | ☑ Yes  | ☑ Yes | ☐ No   | -                |
| Invoices     | ☑ Yes | ☐ No   | ☐ No  | ☐ No   | ☑ Issue ☐ Cancel |


### 7. Translations

Add to `src/integrations/i18n/locales/en.json` and `ar.json`:

```json
{
  "staffPermissions": {
    "title": "Staff Permissions",
    "searchPlaceholder": "Search staff...",
    "restoreDefaults": "Restore role defaults",
    "viewProfile": "View profile",
    "customPermissions": "Custom permissions",
    "usingRoleDefaults": "Using role defaults",
    "resources": {
      "patients": "Patients",
      "dentists": "Dentists",
      "branches": "Branches",
      "appointments": "Appointments",
      "treatment_plans": "Treatment Plans",
      "invoices": "Invoices",
      "payments": "Payments",
      "uploads": "Uploads",
      "subscription": "Subscription",
      "roles": "Roles",
      "notifications": "Notifications",
      "staff": "Staff",
      "treasury": "Treasury"
    },
    "actions": {
      "read": "View",
      "create": "Create",
      "update": "Edit",
      "delete": "Delete",
      "issue": "Issue",
      "cancel": "Cancel",
      "manage": "Manage"
    }
  }
}
```

### 8. Navigation Update

Modify staff table row click in `src/hooks/pages/_app/staff.tsx`:

- Change from opening edit dialog to navigating to `/staff/{memberId}`
- Keep invite member dialog functionality

---

## Data Flow

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as Backend
    participant DB as Database

    User->>FE: Navigate to /staff/member123
    FE->>BE: GET /roles/permissions/grouped
    FE->>BE: GET /roles/members/member123/permissions
    BE->>DB: Query permissions + member_permission
    DB-->>BE: Permission data
    BE-->>FE: Grouped permissions + member status
    FE-->>User: Render permission editor

    User->>FE: Toggle permission checkbox
    FE->>BE: PUT /roles/members/member123/permissions
    BE->>DB: Delete existing, insert new permissions
    DB-->>BE: Success
    BE-->>FE: Updated permissions
    FE-->>User: UI reflects changes

    User->>FE: Click "Restore role defaults"
    FE->>BE: DELETE /roles/members/member123/permissions
    BE->>DB: Delete from member_permission
    DB-->>BE: Success
    BE-->>FE: Role-based permissions
    FE-->>User: Checkboxes reset to role defaults
```



---

## Permission Check Flow (Updated)

```mermaid
flowchart TD
    A[Request with user context] --> B{Is user owner?}
    B -->|Yes| C[Return wildcard *]
    B -->|No| D{Has custom permissions?}
    D -->|Yes| E[Return member_permission entries]
    D -->|No| F[Return role permissions]
    E --> G[Permission check]
    F --> G
    C --> G
```



---

## Files Summary

### Backend - New Files

- `src/db/migrations/XXXX_add_member_permissions.sql`

### Backend - Modified Files

- `src/db/schema/rbac.schema.ts`
- `src/db/schema/index.ts`
- `src/api/v1/roles/roles.schema.ts`
- `src/api/v1/roles/roles.service.ts`
- `src/api/v1/roles/roles.routes.ts`
- `src/api/v1/roles/roles.openapi.ts`
- `src/lib/rbac/permissions.ts`

### Frontend - New Files

- `src/routes/_app/staff/$memberId.tsx`
- `src/pages/_app/staff-detail.tsx`
- `src/components/pages/_app/staff-detail/*` (7 files)
- `src/hooks/pages/_app/staff-detail/*` (4 files)
- `src/api/member-permissions/*` (7 files)
- `src/schemas/pages/_app/staff-detail.ts`

### Frontend - Modified Files

- `src/routes/_app/staff.tsx`
- `src/hooks/pages/_app/staff.tsx`
- `src/integrations/i18n/locales/en.json`
- `src/integrations/i18n/locales/ar.json`
- `src/api/index.ts`

