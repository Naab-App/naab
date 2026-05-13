import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import {
  adjustOutstandingForInvoiceChange,
  syncPaymentFactForPayment
} from '../model/financialAggregates';

export const rebuildClinic = internalMutation({
  args: {
    clinicId: v.id('clinics')
  },
  handler: async (ctx, args) => {
    const [existingCounters, existingFacts, existingStates] = await Promise.all(
      [
        ctx.db
          .query('financialCounters')
          .withIndex('by_clinic_scope', (q) => q.eq('clinicId', args.clinicId))
          .collect(),
        ctx.db
          .query('treasuryPaymentFacts')
          .withIndex('by_clinic_paid_at', (q) =>
            q.eq('clinicId', args.clinicId)
          )
          .collect(),
        ctx.db
          .query('financialAggregateStates')
          .withIndex('by_clinic', (q) => q.eq('clinicId', args.clinicId))
          .collect()
      ]
    );

    await Promise.all([
      ...existingCounters.map((row) => ctx.db.delete(row._id)),
      ...existingFacts.map((row) => ctx.db.delete(row._id)),
      ...existingStates.map((row) => ctx.db.delete(row._id))
    ]);

    const invoices = await ctx.db
      .query('invoices')
      .withIndex('by_clinic', (q) => q.eq('clinicId', args.clinicId))
      .collect();
    for (const invoice of invoices) {
      await adjustOutstandingForInvoiceChange(ctx, null, invoice);
    }

    const payments = await ctx.db
      .query('payments')
      .withIndex('by_clinic_paid_at', (q) => q.eq('clinicId', args.clinicId))
      .collect();
    for (const payment of payments) {
      await syncPaymentFactForPayment(ctx, payment);
    }

    const timestamp = Date.now();
    await ctx.db.insert('financialAggregateStates', {
      clinicId: args.clinicId,
      rebuiltAt: timestamp,
      updatedAt: timestamp
    });

    return {
      invoices: invoices.length,
      payments: payments.length
    };
  }
});
