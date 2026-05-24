# Treatment Plan Migration Checklist

Use this checklist when deploying the treatment-plan migration to staging or production. This migration is **non-destructive**: it does not reset accounts, delete users, or remove clinical or billing history.

## GitHub Actions (production)

Open **Actions → Deploy Backend Production → Run workflow**.

| Mode | When to use |
| --- | --- |
| `deploy` | Normal production deploy. Runs Convex deploy, RBAC seed, then post-deploy data migrations automatically. |
| `run_migrations` | Run data migrations only (no code deploy). Use when functions are already deployed but migrations were skipped or need re-running. |
| `reset_db_and_deploy` | **Destructive.** Wipes production DB, redeploys, then runs migrations. Requires `RESET_PRODUCTION_DB` confirmation. |

Optional workflow inputs:

- **clinic_id** — scope repair/audit to one clinic
- **allow_blockers** — do not fail the workflow when billing blockers remain (logs them instead)

Pushes to `main` that touch backend paths also run **deploy + migrations** automatically.

The migration step fails the workflow when `blockerCount > 0` unless `allow_blockers` is checked. Blockers require manual follow-up (see below).

## Pre-deploy verification (local or CI)

Run from the repo root:

```bash
bun run --cwd naab-be check
bun run --cwd naab-be test
```

Expected:

- Typecheck passes with no errors.
- All backend tests pass, including `tests/treatmentPlanMigration.test.ts`.

## What runs in post-deploy migrations

The CI step `bun scripts/post-deploy-migrations.mjs` runs, in order:

1. `internal/migrations:stripPatientLinkFields`
2. `internal/treatmentPlanMigration:repair`
3. `internal/treatmentPlanMigration:audit` (fails if blockers remain)

Do **not** run `resetAccountTrialsForCurrentOwners` as part of this migration.

## Manual Convex CLI (optional)

If you need to run outside GitHub:

```bash
cd naab-be
bun scripts/post-deploy-migrations.mjs
```

Scoped to one clinic:

```bash
bun scripts/post-deploy-migrations.mjs --clinic-id "<clinic-id>"
```

Audit only:

```bash
bun scripts/convex-cli.mjs run internal/treatmentPlanMigration:audit "{}"
```

## Audit fields

| Count | Meaning |
| --- | --- |
| `treatmentsMissingScope` | Legacy catalog rows missing `scope` |
| `visitToothTreatmentsMissingScope` | Legacy visit lines missing `scope` |
| `visitToothTreatmentsMissingToothNumbers` | Legacy visit lines missing `toothNumbers` |
| `livePlansMissingInvoice` | Live treatment plans without a plan invoice |
| `planVisitsWithLeftoverVisitInvoice` | Plan visits still billed via visit-scoped invoices |
| `repairablePlanVisitsWithLeftoverVisitInvoice` | Leftover visit invoices that can be transferred safely |
| `invoicesWithInvalidOwnership` | Invoices with both or neither billing target (**blocker**) |
| `plansWithDuplicateInvoiceConflict` | Plan has plan invoice and visit invoice (**blocker**) |
| `blockerCount` | Total unresolved billing conflicts |

## Manual follow-up for blockers

If audit reports blockers after repair:

1. **`invoicesWithInvalidOwnership`** — inspect sample invoice IDs. An invoice must have exactly one of `visitId` or `treatmentPlanId`. Fix manually in a controlled maintenance window.
2. **`plansWithDuplicateInvoiceConflict`** — inspect sample plan IDs. A plan must not have both a plan invoice and visit-scoped invoices for its visits. Merge or reassign billing manually; do not auto-delete payments.

## Legacy scope semantics

Treatments and visit lines created before scope support are backfilled as `tooth` scope. This preserves historical billing totals but does not infer jaw/full-mouth intent from names alone. Update catalog scope manually where needed.
