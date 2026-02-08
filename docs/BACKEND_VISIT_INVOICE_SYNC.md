# Backend: Visit Invoice Sync

Use this document to create a GitHub issue for the backend team.

## Summary

Add support for linking visits to invoices. The frontend will call a new batch endpoint to create or update invoices for all of a patient's visits based on their current tooth treatments.

## Requirements

### 1. Add `invoiceId` to Visit model

- Add optional field: `invoiceId?: string | null` to the Visit model and to the Visit API response (e.g. `VisitResponse`).
- When an invoice is created or linked for a visit, persist this link on the visit.

### 2. New endpoint: `POST /api/v1/visits/sync-invoices`

**Request body:**
```json
{
  "patientId": "string"
}
```

**Logic:**
- For each visit of the given patient where `status` is not `completed` and not `cancelled`:
  - If the visit has **no** linked invoice (`invoiceId` is null/absent):
    - If the visit has at least one tooth treatment (`totalPrice > 0`):
      - Create a new **draft** invoice with `totalAmount = visit.totalPrice`, linked to this visit (and set the visit's `invoiceId` to the new invoice id).
    - If the visit has zero treatments, skip (no invoice).
  - If the visit **already has** a linked invoice:
    - Update that invoice's `totalAmount` to match the current `visit.totalPrice` (so price changes in treatments are reflected).
- Return the updated list of visits (with `invoiceId` populated where applicable).

**Response:**
```json
{
  "data": [ /* VisitResponse[] */ ]
}
```

**Notes:**
- Skip visits with status `completed` or `cancelled` (or define product rules: e.g. only create/update for `draft` / `scheduled` / `in_progress`).
- Ensure invoice creation uses the same patient/organization context as the visit.
- Consider idempotency: calling sync multiple times should not duplicate invoices for the same visit.

## Frontend usage

The teeth diagram tab will show a "Save" button. On click, the frontend calls `POST /api/v1/visits/sync-invoices` with the current `patientId`, then invalidates visits and invoices cache so the UI reflects the new/updated invoices.
