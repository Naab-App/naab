import { v } from 'convex/values';
import { clinicMutation } from './functions';
import { paymentMethodValidator } from './lib/clinical';
import {
  createPayment,
  createSplitPayments,
  removePayment,
  updatePaymentAmount
} from './model/billing/payments';

export const create = clinicMutation({
  args: {
    invoiceId: v.id('invoices'),
    paidByPatientId: v.id('patients'),
    amount: v.number(),
    method: paymentMethodValidator,
    notes: v.optional(v.string()),
    paidAt: v.optional(v.number())
  },
  handler: (ctx, args) => createPayment(ctx, args)
});

export const createSplit = clinicMutation({
  args: {
    invoiceId: v.id('invoices'),
    paidByPatientId: v.id('patients'),
    entries: v.array(
      v.object({
        amount: v.number(),
        method: paymentMethodValidator,
        notes: v.optional(v.string()),
        paidAt: v.optional(v.number())
      })
    )
  },
  handler: (ctx, args) => createSplitPayments(ctx, args)
});

export const update = clinicMutation({
  args: {
    paymentId: v.id('payments'),
    amount: v.number()
  },
  handler: (ctx, args) => updatePaymentAmount(ctx, args)
});

export const remove = clinicMutation({
  args: {
    paymentId: v.id('payments')
  },
  handler: (ctx, args) => removePayment(ctx, args.paymentId)
});
