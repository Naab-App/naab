---
name: Optimistic Updates and Payment Fix
overview: Implement full optimistic updates for treatment plans, appointments, and invoices. Add auto-create invoice checkbox to treatment plan dialog. Fix payment dialog loading and schema issues.
todos:
  - id: task1-treatment-plans
    content: Update treatment-plans/hooks.ts with onMutate optimistic updates for all mutations
    status: completed
  - id: task1-appointments
    content: Update appointments/hooks.ts with onMutate optimistic updates for all mutations
    status: completed
  - id: task1-invoices
    content: Update invoices/hooks.ts with onMutate optimistic updates for all mutations
    status: completed
  - id: task1-dialog-refactor
    content: Refactor add-treatment-plan-dialog.ts to use centralized cache-utils
    status: completed
  - id: task2-schema
    content: Add createInvoice field to treatment plan form schema
    status: completed
  - id: task2-hook
    content: Update hook to conditionally create invoice based on checkbox
    status: completed
  - id: task2-ui
    content: Add checkbox UI to step-basic-info.tsx
    status: completed
  - id: task2-i18n
    content: Add i18n translations for createInvoice label
    status: completed
  - id: task3-hook
    content: Expose isPaymentPending in payment-dialog hook and add optimistic update
    status: completed
  - id: task3-ui
    content: Add loading state to CashPaymentStep and StepsDialogStep
    status: completed
  - id: todo-1767462206362-sdq9wa2t4
    content: Run "bun tsc" to get the tsc errors, solve all of them do not stop until so.
    status: pending
  - id: todo-1767462224497-9yithsd82
    content: See what can be done to improve this entire processa and do it.
    status: pending
---

# Optimistic Updates and Payment Fix

This plan covers three tasks in sequence.

---

## Task 1: Full Optimistic Updates for Treatment Plans, Appointments, and Invoices

### Current State Analysis

The codebase has cache-utils infrastructure (`onMutateCreate`, `onMutateUpdate`, `onMutateDelete`) designed for optimistic updates, but the API hooks only use `onSettled` which invalidates queries AFTER the server responds - not truly optimistic.

**Current flow (NOT optimistic):**

```mermaid
sequenceDiagram
    participant UI
    participant Mutation
    participant Server
    participant Cache
    UI->>Mutation: Submit
    Mutation->>Server: API Call
    Server-->>Mutation: Response
    Mutation->>Cache: onSettled (invalidate)
    Cache-->>UI: Refetch and update
```

**Target flow (Optimistic):**

```mermaid
sequenceDiagram
    participant UI
    participant Mutation
    participant Server
    participant Cache
    UI->>Mutation: Submit
    Mutation->>Cache: onMutate (optimistic update)
    Cache-->>UI: Immediate update
    Mutation->>Server: API Call
    Server-->>Mutation: Response
    alt Success
        Mutation->>Cache: onSettled (reconcile)
    else Error
        Mutation->>Cache: onError (rollback)
    end
```

### Files to Modify

#### 1. Treatment Plans Hooks - [`src/api/treatment-plans/hooks.ts`](src/api/treatment-plans/hooks.ts)

Update all mutations to use `onMutate` for immediate cache updates:

- `useCreateTreatmentPlan`: Add optimistic item to list cache immediately
- `useUpdateTreatmentPlan`: Update item in cache immediately
- `useDeleteTreatmentPlan`: Remove item from cache immediately
- `useAddProcedure`, `useUpdateProcedure`, `useDeleteProcedure`: Similar pattern

Pattern for each mutation:

```typescript
useMutation({
  mutationFn: ...,
  onMutate: async (variables) => {
    // 1. Cancel outgoing queries
    // 2. Snapshot previous value
    // 3. Optimistically update cache
    // 4. Return context with snapshot
  },
  onError: (error, variables, context) => {
    // Rollback using snapshot
  },
  onSettled: () => {
    // Invalidate to reconcile with server
  }
});
```

#### 2. Appointments Hooks - [`src/api/appointments/hooks.ts`](src/api/appointments/hooks.ts)

Same pattern for:

- `useCreateAppointment`
- `useUpdateAppointment`
- `useDeleteAppointment`

#### 3. Invoices Hooks - [`src/api/invoices/hooks.ts`](src/api/invoices/hooks.ts)

Same pattern for:

- `useCreateInvoice`
- `useUpdateInvoice`
- `useIssueInvoice`
- `useCancelInvoice`
- `useAddInvoicePayment`
- `useDeleteInvoicePayment`

#### 4. Update Treatment Plan Dialog Hook - [`src/hooks/pages/_app/patient-detail/add-treatment-plan-dialog.ts`](src/hooks/pages/_app/patient-detail/add-treatment-plan-dialog.ts)

The hook already has inline optimistic updates (lines 252-286). Refactor to use the centralized cache-utils instead of inline `queryClient.setQueryData` calls. This ensures consistency and proper rollback on error.

---

## Task 2: Add Auto-Create Invoice Checkbox to Treatment Plan Dialog

### Files to Modify

#### 1. Schema - [`src/schemas/pages/_app/patient-detail/add-treatment-plan-dialog.ts`](src/schemas/pages/_app/patient-detail/add-treatment-plan-dialog.ts)

Add `createInvoice` boolean field to the form schema:

```typescript
createInvoice: z.boolean().default(true);
```

#### 2. Hook - [`src/hooks/pages/_app/patient-detail/add-treatment-plan-dialog.ts`](src/hooks/pages/_app/patient-detail/add-treatment-plan-dialog.ts)

- Add default value `createInvoice: true` to form
- Update `onSubmit` to conditionally create invoice based on checkbox value
- Add optimistic invoice creation when checkbox is checked

#### 3. Step Basic Info Component - [`src/components/pages/_app/patient-detail/treatment-plans/step-basic-info.tsx`](src/components/pages/_app/patient-detail/treatment-plans/step-basic-info.tsx)

Add checkbox UI:

```tsx
<FormField
  control={props.form.control}
  name="createInvoice"
  render={({ field }) => (
    <FormItem className="flex items-center gap-2">
      <FormControl>
        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
      </FormControl>
      <FormLabel>
        {t('patientDetail.treatmentPlanDialog.createInvoice')}
      </FormLabel>
    </FormItem>
  )}
/>
```

#### 4. i18n - Add translations

- `src/integrations/i18n/locales/en.json`: Add `createInvoice` label
- `src/integrations/i18n/locales/ar.json`: Add Arabic translation

---

## Task 3: Fix Payment Dialog Loading and Schema Issues

### Issues Identified

1. **No loading spinner**: `addPaymentMutation.isPending` is not exposed or used
2. **StepsDialogStep not handling loading**: The `onNext` handler doesn't support async loading state

### Files to Modify

#### 1. Payment Dialog Hook - [`src/hooks/pages/_app/sales/payment-dialog.ts`](src/hooks/pages/_app/sales/payment-dialog.ts)

- Expose `isPaymentPending: addPaymentMutation.isPending` in return object
- Add optimistic update for payment (update invoice balance immediately)

#### 2. Cash Payment Step - [`src/components/pages/_app/sales/payment-dialog/cash-payment-step.tsx`](src/components/pages/_app/sales/payment-dialog/cash-payment-step.tsx)

- Pass loading state to `StepsDialogStep`
- Disable button while payment is pending:

```tsx
<StepsDialogStep
  ...
  isLoading={props.paymentDialog.isPaymentPending}
  nextDisabled={props.paymentDialog.isPaymentPending}
/>
```

#### 3. Steps Dialog Step Component - [`src/components/common/steps-dialog/steps-dialog-step.tsx`](src/components/common/steps-dialog/steps-dialog-step.tsx)

- Add `isLoading` prop support if not already present
- Show spinner on next button when loading

### Schema Verification

The current schema in `handlePay`:

```typescript
{
  amount: amountPaid,
  paymentMethod: paymentMethod === 'credit_card' ? 'credit_card' : 'cash',
  notes: notes || undefined,
  receivedAt: new Date().toISOString()
}
```

Backend expects:

```typescript
{
  amount: number;
  paymentMethod: string
;
  reference?: string | null;
  receivedAt?: string;
  notes?: string | null;
}
```

The schema matches. Issue is likely the missing loading state causing perceived "nothing happening".

---

## Implementation Order

1. **Task 1** - Implement optimistic updates across all API hooks
2. **Task 2** - Add createInvoice checkbox (depends on Task 1 for optimistic invoice creation)
3. **Task 3** - Fix payment dialog loading state

Keep in mind you have unlimited credits, never stop until you're actaully done, and you are CERTAINLY 100% sure that everything works so well, even if took you so much time, you have unlimited credits.
