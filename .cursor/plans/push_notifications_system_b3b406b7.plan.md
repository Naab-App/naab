---
name: Push Notifications System
overview: Implement a real-time push notifications system using SSE (Server-Sent Events) with database persistence. Notifications are user-specific and triggered by invoice creation, payment recording, first patient milestone, and appointment assignments by others.
todos:
  - id: be-schema
    content: Create notifications database schema and migration
    status: completed
  - id: be-constants
    content: Add notification constants and permissions to constants.ts
    status: completed
  - id: be-api
    content: Create notifications API feature (schema, openapi, routes, service, helpers)
    status: completed
  - id: be-sse
    content: Implement SSE endpoint for real-time notifications
    status: completed
  - id: be-triggers
    content: Create notification triggers and integrate with existing services
    status: completed
  - id: be-registry
    content: Register notifications routes in registry.ts
    status: completed
  - id: fe-api
    content: Create notifications API layer (types, keys, requests, hooks, cache-utils)
    status: completed
  - id: fe-sse-hook
    content: Create SSE connection hook for real-time updates
    status: completed
  - id: fe-store
    content: Update notifications store to use real API data
    status: completed
  - id: fe-components
    content: Update notifications popover and item components
    status: completed
  - id: fe-i18n
    content: Add i18n translations for notification messages
    status: completed
isProject: false
---

# Push Notifications System

## Architecture Overview

```mermaid
flowchart LR
    subgraph Backend
        InvoiceService --> NotificationService
        PaymentService --> NotificationService
        PatientService --> NotificationService
        AppointmentService --> NotificationService
        NotificationService --> DB[(PostgreSQL)]
        NotificationService --> SSE[SSE Endpoint]
    end
    subgraph Frontend
        SSE --> NotificationStore
        NotificationStore --> NotificationsPopover
        APIHooks --> NotificationStore
    end
```

## Backend Implementation

### 1. Database Schema

Create `src/db/schema/notifications.schema.ts`:

- `notification` table with: id, userId, organizationId, type (enum), title, description, metadata (JSONB), isRead, createdAt
- Notification types: `invoice_created`, `payment_received`, `first_patient`, `appointment_assigned`

### 2. Notifications API Feature

Create `src/api/v1/notifications/` following existing patterns:

| File | Purpose |

| -------------------------- | -------------------------------------- |

| `notifications.schema.ts` | Zod schemas for create/update/response |

| `notifications.openapi.ts` | OpenAPI route definitions |

| `notifications.routes.ts` | Route handlers |

| `notifications.service.ts` | Business logic |

| `notifications.helpers.ts` | Access checks, utilities |

| `index.ts` | Barrel exports |

**Endpoints:**

- `GET /notifications` - List user's notifications (paginated)
- `GET /notifications/unread-count` - Get unread count
- `PATCH /notifications/:id/read` - Mark as read
- `POST /notifications/mark-all-read` - Mark all as read
- `GET /notifications/stream` - SSE endpoint for real-time updates

### 3. SSE (Server-Sent Events) Implementation

In `notifications.routes.ts`, create an SSE endpoint that:

- Maintains a connection per user
- Broadcasts new notifications when created
- Uses Hono's streaming response

Key code pattern:

```typescript
app.get('/stream', requireAuth, async (c) => {
  const userId = c.get('user')?.id;
  return streamSSE(c, async (stream) => {
    // Register connection, send keepalives, broadcast on events
  });
});
```

### 4. Notification Triggers

Create `src/lib/notification-triggers.ts` with functions:

- `triggerInvoiceCreatedNotification(db, invoice, patient)`
- `triggerPaymentReceivedNotification(db, payment, invoice)`
- `triggerFirstPatientNotification(db, organizationId, userId)`
- `triggerAppointmentAssignedNotification(db, appointment, assignedByUserId)`

**Modify existing services:**

| Service | Trigger |

| ------------------------ | ------------------------------------------------------------- |

| `invoices.routes.ts` | Call trigger after invoice creation in `createInvoiceRoute` |

| `invoices.routes.ts` | Call trigger after payment in `addPaymentRoute` |

| `patients.routes.ts` | Check patient count, trigger if first in `createPatientRoute` |

| `appointments.routes.ts` | Compare creator vs dentist userId in `createAppointmentRoute` |

### 5. Constants and Permissions

Add to `src/config/constants.ts`:

- `NOTIFICATION` object with max lengths
- `RESOURCES.NOTIFICATIONS`
- `PERMISSIONS.NOTIFICATIONS_READ`, `PERMISSIONS.NOTIFICATIONS_UPDATE`

---

## Frontend Implementation

### 1. API Layer

Create `src/api/notifications/` with all standard files:

**[types.ts](src/api/notifications/types.ts)**

- `NotificationResponse`, `NotificationListResponse`
- `NotificationType` union: `'invoice_created' | 'payment_received' | 'first_patient' | 'appointment_assigned'`

**[keys.ts](src/api/notifications/keys.ts)**

- `notificationsKeys.all`, `lists()`, `list()`, `unreadCount`

**[requests.ts](src/api/notifications/requests.ts)**

- `getNotificationsFn`, `getUnreadCountFn`, `markAsReadFn`, `markAllAsReadFn`

**[hooks.ts](src/api/notifications/hooks.ts)**

- `notifications.useGetNotifications`
- `notifications.useGetUnreadCount`
- `notifications.useMarkAsRead`
- `notifications.useMarkAllAsRead`

### 2. SSE Hook

Create `src/hooks/common/use-notifications-stream.ts`:

- Establish SSE connection to `/api/v1/notifications/stream`
- On message: update Zustand store and invalidate queries
- Handle reconnection on disconnect
- Clean up on unmount

### 3. Update Notifications Store

Modify [src/stores/notifications.ts](src/stores/notifications.ts):

- Remove mock data
- Add `setNotifications`, `addNotification`, `setUnreadCount` actions
- Integrate with API hooks and SSE stream

### 4. Update Components

**[notifications-popover.tsx](src/components/core/notifications-popover/notifications-popover.tsx)**

- Use `api.notifications.useGetNotifications()` hook
- Use `api.notifications.useMarkAsRead()` mutation
- Use `api.notifications.useMarkAllAsRead()` mutation

**[notification-item.tsx](src/components/core/notifications-popover/notification-item.tsx)**

- Update `NotificationType` and icon/color mappings for new types
- Handle navigation on click (e.g., click invoice notification -> go to invoice)

### 5. i18n Translations

Add to [en.json](src/integrations/i18n/locales/en.json) and [ar.json](src/integrations/i18n/locales/ar.json):

"notifications": {

"title": "Notifications",

"markAllAsRead": "Mark all as read",

"empty": "No notifications",

"showAll": "Show all",

"types": {

"invoiceCreated": {

"title": "New Invoice Created",

"description": "Invoice {{invoiceNumber}} created for {{patientName}}"

},

"paymentReceived": {

"title": "Payment Received",

"description": "Payment of {{amount}} received for invoice {{invoiceNumber}}"

},

"firstPatient": {

"title": "Congratulations!",

"description": "You just added your first patient to the system"

},

"appointmentAssigned": {

"title": "New Appointment",

"description": "{{assignedBy}} assigned you an appointment with {{patientName}}"

}

}

}

---

## Key Files to Create/Modify

### Backend (New Files)

- `src/db/schema/notifications.schema.ts`
- `src/api/v1/notifications/` (6 files)
- `src/lib/notification-triggers.ts`
- `src/db/migrations/0013_*.sql` (auto-generated by Drizzle)

### Backend (Modify)

- `src/db/schema/index.ts` - Export notifications schema
- `src/db/schema/relations.ts` - Add notification relations
- `src/api/v1/registry.ts` - Register notifications routes
- `src/config/constants.ts` - Add notification constants/permissions
- `src/api/v1/invoices/invoices.routes.ts` - Add notification triggers
- `src/api/v1/patients/patients.routes.ts` - Add first patient trigger
- `src/api/v1/appointments/appointments.routes.ts` - Add assignment trigger

### Frontend (New Files)

- `src/api/notifications/` (7 files: types, keys, requests, query-options, hooks, cache-utils, index)
- `src/hooks/common/use-notifications-stream.ts`

### Frontend (Modify)

- `src/api/index.ts` - Export notifications API
- `src/stores/notifications.ts` - Replace mock with real data
- `src/components/core/notifications-popover/notifications-popover.tsx`
- `src/components/core/notifications-popover/notification-item.tsx`
- `src/integrations/i18n/locales/en.json`
- `src/integrations/i18n/locales/ar.json`
