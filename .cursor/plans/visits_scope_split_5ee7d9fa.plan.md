---
name: Visits Scope Split
overview: Introduce separate visit-visibility permissions (My visits vs Other visits) with backend-enforced scope and frontend route/sidebar/data filtering. Ensure dashboard Today Visits is dentist-scoped and `/reservations` is inaccessible without Other visits access.
todos:
  - id: rbac-split-permissions
    content: Add My visits/Other visits permissions in backend constants, seed script, and DB migration with role/member backfill mapping
    status: pending
  - id: permissions-payload-dentist
    content: Return dentistId in roles/me permissions API and align frontend permissions typings/consumers
    status: pending
  - id: backend-visit-scope-enforcement
    content: Enforce own-vs-others scope in visits routes/services for list/detail and mutation endpoints
    status: pending
  - id: frontend-route-guarding
    content: Protect `/reservations` with Other visits permission and keep sidebar/command palette route visibility in sync
    status: pending
  - id: frontend-own-filtering
    content: Apply own-only dentist filtering to dashboard/schedule/patient visit-history data flows for My visits users
    status: pending
  - id: ui-translations-tests
    content: Update staff permission labels/translations and add backend/frontend verification coverage for new behavior
    status: pending
isProject: false
---

# Split Visit Visibility Permissions

## Assumptions Applied

- Treat the split as **visibility scope** (`My visits`, `Other visits`) while keeping existing action permissions (`create/update/delete`).
- Enforce scope on mutations too: users without `Other visits` cannot mutate other dentists' visits.
- `/reservations` requires `Other visits`; users with only `My visits` can still use personal visit surfaces (dashboard card, schedule, patient visit history) but only for their own visits.

## Current Gaps Confirmed

- Dashboard today-visits query is designed to pass `dentistId`, but dentist context is not reliably returned by permissions API.
  - Query usage: [dms-fe/src/hooks/pages/_app/dashboard/today-visits-section.ts](dms-fe/src/hooks/pages/_app/dashboard/today-visits-section.ts)
  - Permissions response shape currently omits `dentistId`: [dms-be/src/api/v1/roles/roles.routes.ts](dms-be/src/api/v1/roles/roles.routes.ts), [dms-be/src/api/v1/roles/roles.schema.ts](dms-be/src/api/v1/roles/roles.schema.ts)
- Backend visit endpoints currently gate by global `visits:read/update/delete` and org access only; own-vs-others scope is not enforced server-side.
  - [dms-be/src/api/v1/visits/visits.routes.ts](dms-be/src/api/v1/visits/visits.routes.ts)
  - [dms-be/src/api/v1/visits/visits.service.ts](dms-be/src/api/v1/visits/visits.service.ts)
  - [dms-be/src/api/v1/visits/visits.helpers.ts](dms-be/src/api/v1/visits/visits.helpers.ts)

## Implementation Blueprint

```mermaid
flowchart LR
  permissionsApi["roles me permissions"] --> routeGuard["route guard and sidebar"]
  permissionsApi --> visitScope["visit scope resolver"]
  visitScope -->|"other visits"| noFilter["unfiltered org visits"]
  visitScope -->|"my visits"| ownFilter["dentistId equals current dentist"]
  ownFilter --> visitsApi["visits endpoints"]
  noFilter --> visitsApi
```



### 1) Add new permissions + migrate existing assignments

- Add new permission constants and defaults in:
  - [dms-be/src/config/constants.ts](dms-be/src/config/constants.ts)
- Update RBAC seed definitions and role assignment flow in:
  - [dms-be/scripts/seed-rbac.ts](dms-be/scripts/seed-rbac.ts)
- Add DB migration to backfill role/member permission mappings from old visit-read permission to the new split:
  - [dms-be/src/db/migrations](dms-be/src/db/migrations)
- Update FE permission constants and generated union usage:
  - [dms-fe/src/constants/core/permissions.ts](dms-fe/src/constants/core/permissions.ts)
  - [dms-fe/src/@types/generated/permissions.ts](dms-fe/src/@types/generated/permissions.ts)
  - [dms-fe/src/@types/generated/api.ts](dms-fe/src/@types/generated/api.ts)

### 2) Return dentist context in permissions API

- Extend response schema to include `dentistId` and return it from `GET /roles/me/permissions`:
  - [dms-be/src/api/v1/roles/roles.schema.ts](dms-be/src/api/v1/roles/roles.schema.ts)
  - [dms-be/src/api/v1/roles/roles.routes.ts](dms-be/src/api/v1/roles/roles.routes.ts)
- Keep FE permissions typing aligned:
  - [dms-fe/src/api/permissions/types.ts](dms-fe/src/api/permissions/types.ts)
  - [dms-fe/src/hooks/common/use-permissions.ts](dms-fe/src/hooks/common/use-permissions.ts)

### 3) Enforce visit scope on backend endpoints

- Add a small scope resolver (has my, has others, dentistId) and apply it in visit routes/services.
- Update route-level checks to allow either visibility permission for read endpoints and enforce scope in service logic:
  - [dms-be/src/lib/route-helpers.ts](dms-be/src/lib/route-helpers.ts)
  - [dms-be/src/api/v1/visits/visits.routes.ts](dms-be/src/api/v1/visits/visits.routes.ts)
  - [dms-be/src/api/v1/visits/visits.service.ts](dms-be/src/api/v1/visits/visits.service.ts)
  - [dms-be/src/api/v1/visits/visits.helpers.ts](dms-be/src/api/v1/visits/visits.helpers.ts)
- Scope-sensitive paths to cover:
  - `GET /visits`, `GET /visits/by-date`, `GET /visits/by-date-range`, `GET /visits/:id`
  - `PATCH /visits/:id`, `DELETE /visits/:id`, batch sync and related visit sub-resources

### 4) Frontend route/sidebar protection and data filtering

- Make `/reservations` require `Other visits` so route guard + sidebar + command palette all hide/block it automatically:
  - [dms-fe/src/constants/core/route-config.ts](dms-fe/src/constants/core/route-config.ts)
  - [dms-fe/src/components/pages/_app/side-bar/navigation-links/navigation-links.tsx](dms-fe/src/components/pages/_app/side-bar/navigation-links/navigation-links.tsx)
  - [dms-fe/src/utils/core/permission-evaluator.ts](dms-fe/src/utils/core/permission-evaluator.ts)
- Keep dashboard card visible for `My visits` and filter by dentist when needed:
  - [dms-fe/src/pages/_app/dashboard.tsx](dms-fe/src/pages/_app/dashboard.tsx)
  - [dms-fe/src/routes/_app/dashboard.tsx](dms-fe/src/routes/_app/dashboard.tsx)
  - [dms-fe/src/hooks/pages/_app/dashboard/today-visits-section.ts](dms-fe/src/hooks/pages/_app/dashboard/today-visits-section.ts)
- Apply own-only dentist filter to non-reservations visit fetches for my-only users:
  - [dms-fe/src/hooks/pages/_app/schedule/use-schedule-page.ts](dms-fe/src/hooks/pages/_app/schedule/use-schedule-page.ts)
  - [dms-fe/src/routes/_app/schedule.tsx](dms-fe/src/routes/_app/schedule.tsx)
  - [dms-fe/src/routes/*app/patients*.$patientId.tsx](dms-fe/src/routes/_app/patients_.$patientId.tsx)
  - [dms-fe/src/hooks/pages/_app/patient-detail/tab-visit-history.ts](dms-fe/src/hooks/pages/_app/patient-detail/tab-visit-history.ts)

### 5) Staff permissions UI + translations

- Show the two new visit visibility permissions clearly in staff permissions matrix/category.
  - [dms-fe/src/components/pages/_app/staff-detail/permission-constants.ts](dms-fe/src/components/pages/_app/staff-detail/permission-constants.ts)
  - [dms-fe/src/components/pages/_app/staff-detail/permission-table.tsx](dms-fe/src/components/pages/_app/staff-detail/permission-table.tsx)
- Add labels for new permission resources in both locales:
  - [dms-fe/src/integrations/i18n/locales/en.json](dms-fe/src/integrations/i18n/locales/en.json)
  - [dms-fe/src/integrations/i18n/locales/ar.json](dms-fe/src/integrations/i18n/locales/ar.json)

### 6) Verification

- Backend:
  - Add/extend integration coverage for scope rules and permissions payload.
  - Suggested files: [dms-be/tests/integration/access-control.test.ts](dms-be/tests/integration/access-control.test.ts), [dms-be/tests/integration/rbac.test.ts](dms-be/tests/integration/rbac.test.ts)
- Frontend:
  - Validate route guard behavior for `/reservations`, sidebar visibility, and dentist-scoped data rendering.
- Type and lint checks:
  - `dms-be`: `bun run type-check`, targeted integration tests
  - `dms-fe`: `bun run typegen`, `bun run check`

