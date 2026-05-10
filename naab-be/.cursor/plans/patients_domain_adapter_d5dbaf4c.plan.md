---
name: patients domain adapter
overview: Restructure the patients domain into a folder-based Convex data module and adopt the Convex TanStack Query adapter for patient reads, while preserving live updates and consolidating all patient-related access behind one public layer.
todos:
  - id: wire-convex-tsq-runtime
    content: Plan the shared QueryClient + ConvexQueryClient setup and provider changes needed for Convex TanStack Query support.
    status: pending
  - id: define-patients-folder-contract
    content: Design the new patients domain folder with queries.ts, hooks.ts, requests.ts, and index.ts, including retention defaults and exported surfaces.
    status: pending
  - id: port-patients-behavior
    content: Map each existing patient hook/request behavior into the new folder while preserving list args, summary search, tooth history filtering, and mutation contracts.
    status: pending
  - id: migrate-patient-consumers
    content: Move all patient-related React and imperative call sites to the new domain layer so raw convexApi.patients access stops being the default.
    status: pending
  - id: retire-shell-workaround
    content: Replace the patient-specific shell live subscriber/store with retained TSQ-backed patient queries once the new patients page flow is wired.
    status: pending
  - id: cleanup-obsolete-files
    content: Remove the old flat patients files and any redundant compatibility glue after imports fully migrate.
    status: pending
isProject: false
---

# Patients Domain Adapter Plan

## Goal
Migrate the patients domain from the current flat files ([src/lib/convex/data/patients.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients.ts) and [src/lib/convex/data/requests/patients.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\requests\patients.ts)) into a folder-based module:

- [src/lib/convex/data/patients/index.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients\index.ts)
- [src/lib/convex/data/patients/queries.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients\queries.ts)
- [src/lib/convex/data/patients/hooks.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients\hooks.ts)
- [src/lib/convex/data/patients/requests.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients\requests.ts)

and make that folder the single frontend entrypoint for patient-related Convex access.

## Architecture Target
```mermaid
flowchart LR
  ui[ComponentsAndPageHooks] --> patientHooks[patients/hooks.ts]
  ui --> patientRequests[patients/requests.ts]
  patientHooks --> patientQueries[patients/queries.ts]
  patientQueries --> tsq[ConvexTanStackAdapter]
  patientRequests --> convexClient[ConvexReactClient]
  tsq --> convexClient
```

## Phase 1: Add the shared Convex + TanStack Query runtime
Introduce the adapter and provider wiring once, because the new patient hooks depend on it.

Files to update:
- [package.json](c:\Dev\Naab\naab-fe\package.json)
- [src/components/core/root-providers.tsx](c:\Dev\Naab\naab-fe\src\components\core\root-providers.tsx)
- likely a new shared setup file under [src/lib/convex/](c:\Dev\Naab\naab-fe\src\lib\convex) for the `QueryClient` / `ConvexQueryClient` composition

Planned changes:
- Add `@tanstack/react-query` and `@convex-dev/react-query`.
- Create one shared `QueryClient` configured for Convex-backed queries:
  - `queryKeyHashFn: convexQueryClient.hashFn()`
  - `queryFn: convexQueryClient.queryFn()`
  - `staleTime: Infinity` for Convex-backed reads
- Connect `ConvexQueryClient` to the shared `QueryClient`.
- Wrap the app with `QueryClientProvider` while keeping the existing Convex auth/provider stack intact.

## Phase 2: Create the new patients folder contract
Build the new patient domain around query factories rather than standalone key files.

Files to create:
- [src/lib/convex/data/patients/index.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients\index.ts)
- [src/lib/convex/data/patients/queries.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients\queries.ts)
- [src/lib/convex/data/patients/hooks.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients\hooks.ts)
- [src/lib/convex/data/patients/requests.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients\requests.ts)

Responsibilities:
- `queries.ts`
  - own all patient query definitions
  - own arg mappers like `toPatientListArgs`
  - expose TSQ-ready Convex query factories so `queryKey` is derived from the factory, not a separate `keys.ts`
  - define per-query retention defaults (`gcTime`) for patient list, summary, detail, and related reads
- `hooks.ts`
  - expose the public React hooks (`useGetPatients`, `useGetPatientsSummary`, `useInfinitePatientsSummary`, `useGetPatient`, `useGetPatientDentists`, `useGetToothHistory`, and patient mutations)
  - keep the current ergonomic surface so call sites still use `patientsHooks.useGetPatients(...)`
- `requests.ts`
  - keep imperative `convexClient.query` / `convexClient.mutation` helpers for non-React code paths
  - preserve ID casting rules using `asConvexId` / `asConvexIdIfPresent`
- `index.ts`
  - re-export the domain surface cleanly

Important preservation rule:
- The current list arg mapping is duplicated in two places, but only the imperative path casts `familyId` and `primaryDentistId` to Convex IDs. The refactor should centralize this deliberately without losing the request-side casting behavior currently in [src/lib/convex/data/requests/patients.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\requests\patients.ts).

## Phase 3: Move patient logic from the old flat files into the new module
Port behavior, not just names.

Behavior to preserve from [src/lib/convex/data/patients.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients.ts):
- list query options and filtering fields
- summary query behavior
- infinite summary search behavior (`search.length >= 3`, paged accumulation)
- patient detail and patient dentists reads
- tooth history post-filtering by `toothNumber`
- create / update / delete / restore / regenerate-link mutation contracts

Planned cleanup:
- Replace the patient-specific use of `useRetainedQueryResult` with TSQ retention for migrated patient reads.
- Remove or deprecate the old flat patient files once all imports have moved.

## Phase 4: Migrate all patient-related consumers to the new patient domain surface
This is the real “everything related to patients” step. The codebase currently bypasses the patient domain in many places.

Primary consumer migrations:
- [src/hooks/pages/_app/patients-page.ts](c:\Dev\Naab\naab-fe\src\hooks\pages\_app\patients-page.ts)
- [src/hooks/common/use-patient-summary-list.ts](c:\Dev\Naab\naab-fe\src\hooks\common\use-patient-summary-list.ts)
- [src/hooks/pages/_app/patients/patient-dialog.ts](c:\Dev\Naab\naab-fe\src\hooks\pages\_app\patients\patient-dialog.ts)
- [src/hooks/pages/_app/patient-detail.ts](c:\Dev\Naab\naab-fe\src\hooks\pages\_app\patient-detail.ts)
- [src/hooks/pages/_app/patient-detail/patient-header.ts](c:\Dev\Naab\naab-fe\src\hooks\pages\_app\patient-detail\patient-header.ts)
- [src/hooks/pages/_app/patient-detail/edit-notes-dialog.ts](c:\Dev\Naab\naab-fe\src\hooks\pages\_app\patient-detail\edit-notes-dialog.ts)
- [src/hooks/pages/_app/patient-detail/tab-visit-history.ts](c:\Dev\Naab\naab-fe\src\hooks\pages\_app\patient-detail\tab-visit-history.ts)
- [src/hooks/pages/_app/reservations/reservations-calendar.ts](c:\Dev\Naab\naab-fe\src\hooks\pages\_app\reservations\reservations-calendar.ts)
- [src/components/dialogts/core/create-visit-dialog-manager.tsx](c:\Dev\Naab\naab-fe\src\components\dialogts\core\create-visit-dialog-manager.tsx)
- [src/components/dialogts/pages/_app/families/families-dialog/family-details-dialog.tsx](c:\Dev\Naab\naab-fe\src\components\dialogts\pages\_app\families\families-dialog\family-details-dialog.tsx)
- [src/hooks/core/breadcrumbs.ts](c:\Dev\Naab\naab-fe\src\hooks\core\breadcrumbs.ts)
- [src/stores/dialogs/selectors.ts](c:\Dev\Naab\naab-fe\src\stores\dialogs\selectors.ts)
- [src/lib/pages/_app/sales/preview-payment.tsx](c:\Dev\Naab\naab-fe\src\lib\pages\_app\sales\preview-payment.tsx)
- [src/lib/pages/_app/sales/download-invoice.tsx](c:\Dev\Naab\naab-fe\src\lib\pages\_app\sales\download-invoice.tsx)

Migration rule:
- React reads should move to `patients/hooks.ts`.
- Non-React or callback-driven reads should move to `patients/requests.ts`.
- Raw `convexApi.patients.*` access should stop being the default path for patient-related UI code.

## Phase 5: Replace the patient-specific shell warming workaround
Today the patients page keeps a list warm through a dedicated store + shell subscriber pair:
- [src/components/core/convex-app-shell-live-subscribers.tsx](c:\Dev\Naab\naab-fe\src\components\core\convex-app-shell-live-subscribers.tsx)
- [src/stores/convex-app-live-patients-list.ts](c:\Dev\Naab\naab-fe\src\stores\convex-app-live-patients-list.ts)
- [src/routes/_app.tsx](c:\Dev\Naab\naab-fe\src\routes\_app.tsx)

With TSQ-backed retained patient queries, this patient-only shell subscriber should become unnecessary.

Plan:
- migrate the patients page list to the new query factory / hook
- verify retained cache covers the same UX goal
- then remove the patient-specific live store + shell subscriber if no other domain depends on them

## Phase 6: Define patient-domain retention defaults
Set explicit retention policy in `patients/queries.ts` instead of relying on ad hoc shell subscriptions.

Suggested starting defaults for the patient rollout:
- patient list / summary: medium retention (for route-to-route return UX)
- patient detail: medium retention if reused often
- patient dentists: medium retention where patient-detail tabs depend on it
- tooth history: shorter retention if it is heavier

The exact durations can stay centralized in `queries.ts` so they are easy to tune later.

## Phase 7: Validate compatibility and remove obsolete imports
After the migration:
- update import paths from [src/lib/convex/data/patients.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\patients.ts) and [src/lib/convex/data/requests/patients.ts](c:\Dev\Naab\naab-fe\src\lib\convex\data\requests\patients.ts) to the new folder exports
- confirm patient mutations still keep the same callback contract used elsewhere (`MutationCallbacks` / mutation request semantics)
- confirm the patient page, family patient search, patient detail flows, reservations, and invoice helpers still resolve through the new domain layer
- delete the obsolete flat patient files once imports are fully migrated

## Key Risks To Guard Against
- Divergent ID handling between hook-side and request-side patient list args.
- Regressing `useInfinitePatientsSummary` behavior while converting it to TSQ-backed retained queries.
- Missing direct `convexApi.patients.*` call sites and leaving a split architecture behind.
- Removing the shell subscriber before retained patient queries demonstrably cover the patients-page UX.
- Overusing optimistic updates across many paginated/filter variants; start with server-pushed live updates and add optimistic cache patches only where the affected patient query set is obvious.