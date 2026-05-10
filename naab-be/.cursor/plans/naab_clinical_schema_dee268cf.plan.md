---
name: Naab Clinical Schema
overview: Build the full Convex backend schema + business logic for Naab's clinical domain (patients, families, treatments, visits, treatment plans, invoices, payments, refunds, ledger, prescriptions, allergies, stock, expenses, exports), wired into the existing auth/clinic/RBAC foundation.
todos:
  - id: phase-0
    content: Phase 0 — Save design spec at docs/superpowers/specs/2026-04-19-naab-clinical-schema-design.md and add error codes to convex/lib/shared/errors.ts (and keep `naab-fe/src/lib/shared/errors.ts` aligned)
    status: pending
  - id: phase-1
    content: "Phase 1 — Schema migration: trim branches and add 16 new tables to convex/schema.ts; run codegen"
    status: pending
  - id: phase-2
    content: "Phase 2 — RBAC catalog expansion: add CRUD + dentist-scoped permissions; update default role assignments; reseed"
    status: pending
  - id: phase-3
    content: "Phase 3 — People layer: families, patients (with denormalized aggregates), patientAllergies, patientAttachments"
    status: pending
  - id: phase-4
    content: "Phase 4 — Catalogs: treatments, allergies, stockItems, branchStock helpers"
    status: pending
  - id: phase-5
    content: "Phase 5 — Clinical work: treatmentPlans, visits (state machine), visitToothTreatments (uniqueness), visitStockItems (stock validation)"
    status: pending
  - id: phase-6
    content: "Phase 6 — Money: invoices (XOR), payments (credit-method), paymentRefunds, patientLedger, LIFO refund algorithm, recompute helpers"
    status: pending
  - id: phase-7
    content: "Phase 7 — Async/templates: prescriptions + medications, expenses + items, exportJobs skeleton with stub action"
    status: pending
  - id: phase-8
    content: "Phase 8 — Cascade integration: wire all soft-delete and status cascades; end-to-end cascade tests"
    status: pending
  - id: phase-9
    content: "Phase 9 — FE codemod: rename appointments→visits permissions, add new permission constants, narrow VisitStatus, drop regenerate-link"
    status: pending
  - id: phase-10
    content: "Phase 10 — Verification: tests, codegen, seed, dev boot, end-to-end smoke test, final commit"
    status: pending
isProject: false
---

# Naab Clinical Schema Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan phase-by-phase. The full design spec lives at `docs/superpowers/specs/2026-04-19-naab-clinical-schema-design.md` (Phase 0) — read it before writing any code.

**Goal:** Implement the 16-table clinical schema + invariants + cascades + LIFO refund algorithm + RBAC expansion described in the spec.

**Architecture:** Single Convex project. New tables added to [`convex/schema.ts`](convex/schema.ts) alongside existing auth/RBAC tables. Domain logic in `convex/model/<domain>/<file>.ts`. Public queries/mutations in `convex/<entity>.ts`. All mutations go through existing `clinicQuery`/`clinicMutation` + `requireClinicPermission` builders from [`convex/functions.ts`](convex/functions.ts). Dentist scoping reuses [`convex/model/authz/dentist.ts`](convex/model/authz/dentist.ts), extended for treatment plans, prescriptions, and invoices.

**Tech Stack:** Convex 1.x, TypeScript strict, Bun, Vitest (matching `tests/ses.test.ts`), error catalog in `convex/lib/shared/errors.ts` (keep `naab-fe/src/lib/shared/errors.ts` aligned).

**Out of scope (deferred):**
- Dashboard aggregations (per-dentist counts, outstanding totals, treasury)
- Punctuality / `lateVisitCount` math
- ExportJobs CSV/XLSX rendering (skeleton + status mutations only; the rendering action is a stub)
- FE UI changes beyond the permission codemod + route-permissions update

---

## Data model overview

```mermaid
graph LR
    subgraph people [People]
        Patient
        Family
        Allergy
        PatientAllergy
        PatientAttachment
    end
    subgraph clinical [Clinical]
        Treatment
        TreatmentPlan
        Visit
        VisitToothTreatment
        VisitStockItem
    end
    subgraph inventory [Inventory]
        StockItem
        BranchStock
        Expense
        ExpenseItem
    end
    subgraph money [Money]
        Invoice
        Payment
        PaymentRefund
        PatientLedger
    end
    subgraph async [Async]
        Prescription
        PrescriptionMedication
        ExportJob
    end

    Patient -->|familyId| Family
    Family -->|headPatientId| Patient
    Patient --> PatientAllergy
    Allergy --> PatientAllergy
    Patient --> PatientAttachment
    Patient --> TreatmentPlan
    Patient --> Visit
    TreatmentPlan --> Visit
    Visit --> VisitToothTreatment
    Treatment --> VisitToothTreatment
    Visit --> VisitStockItem
    StockItem --> VisitStockItem
    StockItem --> BranchStock
    Expense --> ExpenseItem
    StockItem --> ExpenseItem
    Invoice -->|XOR| Visit
    Invoice -->|XOR| TreatmentPlan
    Invoice --> Payment
    Payment --> PaymentRefund
    Payment -->|paidByPatientId snapshot| Patient
    PaymentRefund --> PatientLedger
    Patient --> PatientLedger
    Patient --> Prescription
    Prescription --> PrescriptionMedication
```

---

## Phase 0 — Spec doc + error codes

**Files:**
- Create: `docs/superpowers/specs/2026-04-19-naab-clinical-schema-design.md`
- Modify: `convex/lib/shared/errors.ts` and `naab-fe/src/lib/shared/errors.ts` (identical catalogs)

- [ ] **0.1** Save the brainstormed design (table list, per-table fields, cascade rules, LIFO algorithm, RBAC notes) into the spec file. This is the source of truth for everything below.
- [ ] **0.2** Add error codes to `convex/lib/shared/errors.ts` and mirror in `naab-fe/src/lib/shared/errors.ts`:
  - Clinical: `PATIENT_NOT_FOUND`, `FAMILY_NOT_FOUND`, `FAMILY_HEAD_NOT_MEMBER`, `VISIT_NOT_FOUND`, `TREATMENT_PLAN_NOT_FOUND`, `TREATMENT_NOT_FOUND`, `ALLERGY_NOT_FOUND`, `ALLERGY_ALREADY_ASSIGNED`, `STOCK_ITEM_NOT_FOUND`, `INSUFFICIENT_STOCK`, `TOOTH_TREATMENT_DUPLICATE`, `PRESCRIPTION_NOT_FOUND`, `EXPENSE_NOT_FOUND`, `PATIENT_ATTACHMENT_NOT_FOUND`
  - Billing: `INVOICE_NOT_FOUND`, `INVOICE_XOR_VIOLATION`, `INVOICE_VISIT_IN_PLAN`, `INVOICE_LOCKED`, `INVOICE_OVERPAYMENT`, `PAYMENT_NOT_FOUND`, `INSUFFICIENT_BALANCE`, `BALANCE_WOULD_GO_NEGATIVE`, `LEDGER_INCONSISTENCY`
  - Async: `EXPORT_JOB_NOT_FOUND`
- [ ] **0.3** Commit: `feat(errors): add clinical and billing error codes`

---

## Phase 1 — Schema migration

**Files:**
- Modify: [`convex/schema.ts`](convex/schema.ts)

- [ ] **1.1** Trim `branches`: drop `code`, `city`, `isActive`, `deletedAt`. Keep `clinicId`, `name`, `phone`, `email`, `address`, `isMain`, `createdAt`, `updatedAt`.
- [ ] **1.2** Add Group A tables: `families`, `patients`, `allergies`, `patientAllergies`, `patientAttachments`. Use exact field definitions from spec Section 2.
- [ ] **1.3** Add Group B tables: `treatments`, `treatmentPlans`, `visits`, `visitToothTreatments`, `visitStockItems`.
- [ ] **1.4** Add Group C tables: `stockItems`, `branchStock`, `expenses`, `expenseItems`.
- [ ] **1.5** Add Group D tables: `invoices`, `payments`, `paymentRefunds`, `patientLedger`.
- [ ] **1.6** Add Group E tables: `prescriptions`, `prescriptionMedications`, `exportJobs`.
- [ ] **1.7** Run `bunx convex codegen` and verify zero errors.
- [ ] **1.8** Commit: `feat(schema): add clinical, billing, and inventory tables`

---

## Phase 2 — RBAC catalog expansion

**Files:**
- Modify: [`convex/lib/rbac/catalog.ts`](convex/lib/rbac/catalog.ts)
- Modify: [`convex/lib/rbac/constants.ts`](convex/lib/rbac/constants.ts)
- Modify: [`convex/model/authz/permissionCatalog.ts`](convex/model/authz/permissionCatalog.ts)
- Modify: [`convex/model/authz/rbacSeed.ts`](convex/model/authz/rbacSeed.ts)
- Modify: [`convex/internal/rbac.ts`](convex/internal/rbac.ts) (re-seed function)

- [ ] **2.1** Add CRUD permissions for new resources: `families`, `treatments`, `allergies`, `prescriptions`, `expenses`, `stock`, `patient_attachments`. Each gets `create | read | update | delete`.
- [ ] **2.2** Add dentist-scoped read pairs for: `visits`, `treatment_plans`, `prescriptions`, `invoices` — each gets `my_X:read` AND `other_X:read` in addition to `create | update | delete`.
- [ ] **2.3** Add `exports:create | exports:read`.
- [ ] **2.4** Update default role assignments in `rbacSeed.ts`:
  - Owner: wildcard `*` (already)
  - Dentist (system role): `patients:read`, `patients:update`, `my_visits:read`, `my_treatment_plans:read`, `my_prescriptions:read`, `my_invoices:read`, plus create/update for those, plus `treatments:read`, `allergies:read`, `stock:read`
  - Receptionist (system role): `patients:*`, `families:*`, `visits:*` (other_visits), `treatment_plans:*` (other), `invoices:*` (other), `payments:*`, `prescriptions:read` (other)
  - (Adjust role names to match what already exists in `rbacSeed.ts`.)
- [ ] **2.5** Re-run seeder: `bunx convex run internal/rbac:seed`. Verify new permissions appear in DB.
- [ ] **2.6** Commit: `feat(rbac): expand permission catalog for clinical, billing, async`

---

## Phase 3 — People layer

**Files (per entity, repeat the pattern):**
- Create: `convex/<entity>.ts` (public queries + mutations)
- Create: `convex/model/clinical/<entity>.ts` (internal helpers, validation, recomputers)
- Create: `tests/<entity>.test.ts` (Vitest, follow `tests/ses.test.ts` pattern)

- [ ] **3.1 Families:** CRUD with invariant — `headPatientId` (when set) must point to a patient where `patient.familyId == this family`. On family soft-delete, set `patient.familyId = null` for all members.
- [ ] **3.2 Patients:** CRUD. Initialize all denormalized aggregates (`balance`, `totalInvoiced`, `totalPaid`, `totalUnpaid`, `visitCount`, `lastVisitAt`) to 0/null on create. On soft-delete, cascade-soft-delete `treatmentPlans`, `visits`, `prescriptions`, `patientAttachments`, `patientAllergies` (Phase 8 wires the cascades; Phase 3 just leaves the hooks).
- [ ] **3.3 PatientAllergies:** Assign/unassign mutations with `(patientId, allergyId)` uniqueness check (throws `ALLERGY_ALREADY_ASSIGNED`).
- [ ] **3.4 PatientAttachments:** CRUD using Convex `_storage`. `generateUploadUrl` mutation + `confirmUpload` mutation pattern. Soft-delete on row, file in `_storage` is left in place (no GC in v1).
- [ ] **3.5** Commit per entity: `feat(<entity>): CRUD + invariants`

---

## Phase 4 — Catalogs

- [ ] **4.1 Treatments:** CRUD. `isActive` toggle. No price-history snapshots needed at this layer — `visitToothTreatments` snapshots `catalogPrice` itself.
- [ ] **4.2 Allergies:** CRUD with `(clinicId, name)` uniqueness check.
- [ ] **4.3 StockItems:** CRUD. `isActive` toggle. Uses `_storage` for image (same pattern as patientAttachments).
- [ ] **4.4 BranchStock:** Internal helper module (no public CRUD; managed via expenses + visit attachment). Public read query for "stock at branch X." Add helper `requireSufficientStock(ctx, branchId, stockItemId, qty)` used by visit-stock attachment.
- [ ] **4.5** Commit per entity.

---

## Phase 5 — Clinical work

- [ ] **5.1 TreatmentPlans:** CRUD. `cancelledAt` + `cancellationReason` for explicit cancel. "Completed" state is derived (not stored) from child visits.
- [ ] **5.2 Visits:** CRUD with strict status state-machine: `scheduled → completed | cancelled | no_show`. Reject invalid transitions. Set `completedAt` / `cancelledAt` / `noShowAt` on transition. On status change, trigger recomputers (Phase 6/8).
- [ ] **5.3 VisitToothTreatments:** Add/update/remove. On add: snapshot `catalogPrice` from `treatments[treatmentId].price`. Enforce `(visitId, toothNumber, treatmentId)` uniqueness — throw `TOOTH_TREATMENT_DUPLICATE`. On any change: recompute `visit.totalPrice`, then trigger LIFO refund if invoice exists and `effectivePrice` decreased (Phase 6).
- [ ] **5.4 VisitStockItems:** Add/update/remove. On add: call `requireSufficientStock`, then decrement `branchStock.physicalQuantity`. On remove or visit cancel/delete/relocate: restore `branchStock`. On visit relocation between branches: restore at old branch, deduct at new (transactional).
- [ ] **5.5** Commit per entity.

---

## Phase 6 — Money

**Files:**
- Create: `convex/invoices.ts`, `convex/payments.ts`, `convex/paymentRefunds.ts`, `convex/patientLedger.ts`
- Create: `convex/model/billing/invoices.ts` — XOR validation, invoice number generator
- Create: `convex/model/billing/payments.ts` — payment validation, credit-method handling
- Create: `convex/model/billing/refunds.ts` — **the LIFO algorithm** (per spec Section 3.4)
- Create: `convex/model/billing/ledger.ts` — `appendLedgerEntry(ctx, patientId, amount, type, refType, refId)` (atomic with patient.balance update)
- Create: `convex/model/billing/recompute.ts` — `recomputeInvoice(ctx, invoiceId)`, `recomputePatient(ctx, patientId)`, `recomputeVisit(ctx, visitId)`

- [ ] **6.1 PatientLedger helper:** Implement `appendLedgerEntry`. Reads current `patient.balance`, computes new `balanceAfter`, throws `BALANCE_WOULD_GO_NEGATIVE` if signed amount would push it below zero (except for `manual_adjustment` which is owner-only). Writes ledger row + updates `patient.balance` in one mutation.
- [ ] **6.2 Recompute helpers:** Pure functions that read all source rows and write the denormalized aggregate. Per spec Section 3.6 invariants. Tests must verify aggregate matches truth.
- [ ] **6.3 Invoices:** CRUD. Enforce XOR (`visitId` xor `treatmentPlanId`). On create with `visitId`: reject if `visit.treatmentPlanId` is non-null (`INVOICE_VISIT_IN_PLAN`). Generate sequential `invoiceNumber` per clinic atomically. Issue mutation: status → `issued`, set `issuedAt`, lock financial fields. Cancel mutation: triggers full LIFO refund of every payment (Phase 6.5).
- [ ] **6.4 Payments:** Create only (no update/delete; refunds are append-only). On create with `method == 'credit'`: call `appendLedgerEntry` with negative amount. Validate `paidByPatientId` is in same clinic. Snapshot `paidByPatientNameSnapshot`. Reject if total payments would exceed `invoice.totalAmount` (`INVOICE_OVERPAYMENT`). After insert: recompute invoice + patient aggregates.
- [ ] **6.5 LIFO refund algorithm:** Implement `applyLifoRefund(ctx, invoiceId, refundAmount, reason, triggeredByEntity, userId)` exactly as spec Section 3.4 pseudocode. Walks `payments` newest-first by `paidAt DESC, _creationTime DESC`. Per payment: insert `paymentRefunds` row, decrement `payment.effectiveAmount`, append `+take` ledger entry on `paidByPatientId`, bump `patient.balance`. Throws `LEDGER_INCONSISTENCY` if `remaining > 0` after exhausting payments.
- [ ] **6.6 Tests for LIFO:** Cover the worked example from spec (110 ILS invoice, P1=60 + P2=50, refund 25 → P2 reduced to 25, Person B balance +25, P1 untouched). Plus: full-cancel refunds all payments, multi-payer scenarios, edge case where one payment fully covers refund.
- [ ] **6.7** Commit per file.

---

## Phase 7 — Async / templates

- [ ] **7.1 Prescriptions + PrescriptionMedications:** CRUD. Issue mutation locks medications list (no edits after `status == 'issued'`).
- [ ] **7.2 Expenses + ExpenseItems:** CRUD. On create with `category == 'stock_purchase'`: increment `branchStock.physicalQuantity` per item. On expense soft-delete: decrement (reject if would push branchStock negative — `INSUFFICIENT_STOCK`).
- [ ] **7.3 ExportJobs (skeleton):** Schema + CRUD for the job rows. `createExportJob` mutation creates row with `status: 'pending'`. Stub action `convex/internal/exports.ts:processExportJob` that just transitions `pending → processing → failed` with `errorMessage: 'Not implemented yet'` and a clear `TODO(exports): wire CSV/XLSX renderer` comment. Frontend can already wire to the table.
- [ ] **7.4** Commit per file.

---

## Phase 8 — Cascade integration

This phase wires the deletion + status cascade rules from spec Section 3.2 into the actual mutations created in earlier phases. Helpers live in `convex/model/cascade/<parent>.ts`.

- [ ] **8.1 Patient soft-delete cascade:** When `patients.deletedAt` is set, soft-delete child treatmentPlans/visits/prescriptions/patientAttachments/patientAllergies. Each child's deletion may itself trigger LIFO refunds via Phase 6.5.
- [ ] **8.2 TreatmentPlan soft-delete cascade:** Soft-delete child visits, then trigger LIFO refund on the plan's invoice (full refund of `totalAmount`).
- [ ] **8.3 Visit soft-delete cascade:** Hard-delete `visitToothTreatments` and `visitStockItems` (restore branch stock for each). Trigger LIFO refund equal to `visit.totalPrice` on the visit's invoice (if standalone) or the parent plan's invoice (if in a plan).
- [ ] **8.4 Visit status transition side effects:** `→ cancelled` or `→ no_show` triggers stock restoration + invoice recompute (LIFO refund if issued).
- [ ] **8.5 Treatment / Allergy / StockItem catalog soft-delete:** Existing references keep working via snapshots; new attachments are blocked by checking `deletedAt` in the attach mutation.
- [ ] **8.6 Family soft-delete:** Set `patients.familyId = null` for all members; clear `headPatientId`.
- [ ] **8.7 Dentist soft-delete:** Reject if dentist has any non-cancelled visits / treatment plans / prescriptions; hint user to reassign first.
- [ ] **8.8 End-to-end cascade tests:** Test the full chain — delete a patient with active visits + invoices + payments, assert all aggregates settle correctly and ledger entries are consistent.
- [ ] **8.9** Commit per cascade file.

---

## Phase 9 — FE codemod (cross-repo, scope-limited)

**Repo:** `c:/Dev/Naab/naab-fe`

**Files:**
- Modify: `src/constants/core/route-permissions.ts`
- Modify: any file referencing `PERMISSIONS.APPOINTMENTS_*` (find via `rg "APPOINTMENTS"`)
- Modify: `src/api/visits/types.ts` — narrow `VisitStatus` to `'scheduled' | 'completed' | 'cancelled' | 'no_show'` and remove `lateByMinutes`, `patientArrivedAt`, `checkedInAt`
- Modify: `src/api/patients/requests.ts` — remove `regenerateLink` request
- Modify: `src/api/patients/types.ts` — remove `RegenerateLinkResponse` and related fields

- [ ] **9.1** Rename `PERMISSIONS.APPOINTMENTS_*` → `PERMISSIONS.VISITS_*` and resource string `'appointments:*'` → `'visits:*'`. Run `bun run lint:fix && bun run tsc`.
- [ ] **9.2** Add new permission constants for the new BE resources: `FAMILIES_*`, `TREATMENTS_*`, `ALLERGIES_*`, `STOCK_*`, `EXPENSES_*`, `PRESCRIPTIONS_*`, `PATIENT_ATTACHMENTS_*`, `EXPORTS_*`.
- [ ] **9.3** Add `MY_VISITS_READ`, `OTHER_VISITS_READ`, `MY_TREATMENT_PLANS_READ`, `OTHER_TREATMENT_PLANS_READ`, `MY_PRESCRIPTIONS_READ`, `OTHER_PRESCRIPTIONS_READ`, `MY_INVOICES_READ`, `OTHER_INVOICES_READ`.
- [ ] **9.4** Narrow `VisitStatus` enum and remove the punctuality-related fields. TypeScript will surface every consumer — fix the call sites (likely status badge/filter components).
- [ ] **9.5** Remove `regenerateLink` API + any UI button.
- [ ] **9.6** Run `bun run check` (lint + tsc + format) until clean.
- [ ] **9.7** Commit: `refactor(perms,visits): align FE with naab-be-convex schema`

---

## Phase 10 — Verification

- [ ] **10.1** `bun run test` — all new tests pass.
- [ ] **10.2** `bunx convex codegen` — zero errors.
- [ ] **10.3** `bunx convex run internal/rbac:seed` — completes cleanly with new permissions seeded.
- [ ] **10.4** `bun run dev` — server boots without runtime errors.
- [ ] **10.5** Manual smoke test against a local clinic: create patient → schedule visit → add tooth treatment → complete visit → issue invoice → record payment → delete the visit → assert payment refund landed on payer's ledger AND `patient.balance` updated.
- [ ] **10.6** Final commit: `chore: clinical schema implementation complete`

---

## Risks / known caveats

- **Convex has no foreign keys.** Every cross-table integrity invariant is enforced inside mutation handlers. A bug in a cascade helper can leave the DB in an inconsistent state — Phase 8 tests are critical.
- **Denormalized aggregates can drift.** Every mutation that touches a source field must call the right recomputer in the same transaction. Phase 6.2 helpers must be the ONLY way these fields are written.
- **No global patient identity across clinics.** A real person who's a patient at Clinic A and Clinic B has two separate `patients` rows. Documented as deliberate.
- **ExportJobs file generation deferred.** Job rows can be created and listed; the actual file content is not produced. Frontend can still build the UI against the schema.
- **No background reconciliation job.** If aggregates drift due to a bug, you'll need a one-shot internal mutation to recompute everything. Not built — flag as a v1.1 follow-up if you want it.

## Success criteria

- All 16 new tables present in `convex/schema.ts`, all indexes match the spec.
- `bunx convex codegen` produces a typed `api` covering every new function.
- Phase 6.6 LIFO test scenarios all pass.
- Manual smoke test (10.5) completes end-to-end without errors.
- FE compiles cleanly after Phase 9.