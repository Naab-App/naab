# Naab Clinical Schema Design

## Summary

This document is the backend source of truth for the Convex clinical domain in
`naab-be-convex`.

- Scope is backend only.
- Branches are always active and non-deletable in v1.
- Refunds are internal patient credit only.
- Automatic refunds are owned by invoice recomputation, not by cascades.
- Invoice numbering is clinic-local through `clinics.nextInvoiceNumber`.

## Tables

The implementation adds 21 new tables:

1. `families`
2. `patients`
3. `allergies`
4. `patientAllergies`
5. `patientAttachments`
6. `treatments`
7. `treatmentPlans`
8. `visits`
9. `visitToothTreatments`
10. `visitStockItems`
11. `stockItems`
12. `branchStock`
13. `expenses`
14. `expenseItems`
15. `invoices`
16. `payments`
17. `paymentRefunds`
18. `patientLedger`
19. `prescriptions`
20. `prescriptionMedications`
21. `exportJobs`

## Branch Lifecycle

- `branches` keeps `code` and `city`
- `branches` drops `isActive`
- `branches` drops `deletedAt`
- branch delete is not implemented in v1

## RBAC Model

- Visits remain split into `my_visits:*` and `other_visits:*`
- Treatment plans become `my_treatment_plans:*` and `other_treatment_plans:*`
- Invoices become `my_invoices:*` and `other_invoices:*`
- Prescriptions become `my_prescriptions:*` and `other_prescriptions:*`
- Dentists creating `my_*` records are auto-assigned to themselves
- Reassigning a dentist or creating a record for another dentist requires the
  matching `other_*` permission

## Money Rules

- Invoice target totals are derived from source rows
- Payments are append-only
- Refunds are append-only
- Ledger is append-only
- Recompute issues only the refund delta when effective collected payments
  exceed the current invoice target total
- Invoice cancellation is the only explicit direct refund path

## Cascades

- Cascades mutate source rows and restore stock when needed
- Cascades do not directly create refunds except invoice cancellation
- After structural changes, recompute owns financial reconciliation

## Deferred

- Dashboard aggregations
- External refund payout tracking
- Medication master catalog
- Export file rendering
