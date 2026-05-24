import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { patientName } from './clinical/common';

type ReadCtx = Pick<QueryCtx | MutationCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;

type CounterDelta = {
  outstandingTotal?: number;
  outstandingCount?: number;
  paymentTotal?: number;
  paymentCount?: number;
};

type CounterScope = {
  clinicId: Id<'clinics'>;
  dentistId?: Id<'dentists'>;
};

function scopeFor(dentistId: Id<'dentists'> | undefined) {
  return dentistId === undefined ? 'clinic' : 'dentist';
}

function hasDelta(delta: CounterDelta): boolean {
  return Boolean(
    delta.outstandingTotal ||
    delta.outstandingCount ||
    delta.paymentTotal ||
    delta.paymentCount
  );
}

function invoiceOutstandingContribution(invoice: Doc<'invoices'> | null) {
  if (!invoice || invoice.deletedAt !== undefined) {
    return { total: 0, count: 0 };
  }

  const total = Math.max(invoice.totalAmount - invoice.paidAmount, 0);
  return { total, count: total > 0 ? 1 : 0 };
}

function paymentContribution(
  fact: Pick<
    Doc<'treasuryPaymentFacts'>,
    'effectiveAmount' | 'invoiceDeletedAt'
  > | null
) {
  if (
    !fact ||
    fact.invoiceDeletedAt !== undefined ||
    fact.effectiveAmount <= 0
  ) {
    return { total: 0, count: 0 };
  }

  return { total: fact.effectiveAmount, count: 1 };
}

async function getCounter(
  ctx: ReadCtx,
  scope: CounterScope
): Promise<Doc<'financialCounters'> | null> {
  return await ctx.db
    .query('financialCounters')
    .withIndex('by_clinic_scope_dentist', (q) =>
      q
        .eq('clinicId', scope.clinicId)
        .eq('scope', scopeFor(scope.dentistId))
        .eq('dentistId', scope.dentistId)
    )
    .first();
}

export async function getFinancialCounter(
  ctx: ReadCtx,
  scope: CounterScope
): Promise<Doc<'financialCounters'> | null> {
  return await getCounter(ctx, scope);
}

export async function listFinancialCountersForScope(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  scope: 'clinic' | 'dentist'
): Promise<Doc<'financialCounters'>[]> {
  return await ctx.db
    .query('financialCounters')
    .withIndex('by_clinic_scope', (q) =>
      q.eq('clinicId', clinicId).eq('scope', scope)
    )
    .collect();
}

export async function financialAggregatesReady(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>
): Promise<boolean> {
  const state = await ctx.db
    .query('financialAggregateStates')
    .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
    .first();

  return state !== null;
}

async function adjustCounter(
  ctx: WriteCtx,
  scope: CounterScope,
  delta: CounterDelta
) {
  if (!hasDelta(delta)) {
    return;
  }

  const existing = await getCounter(ctx, scope);
  const timestamp = Date.now();
  if (!existing) {
    await ctx.db.insert('financialCounters', {
      clinicId: scope.clinicId,
      scope: scopeFor(scope.dentistId),
      dentistId: scope.dentistId,
      outstandingTotal: delta.outstandingTotal ?? 0,
      outstandingCount: delta.outstandingCount ?? 0,
      paymentTotal: delta.paymentTotal ?? 0,
      paymentCount: delta.paymentCount ?? 0,
      updatedAt: timestamp
    });
    return;
  }

  await ctx.db.patch(existing._id, {
    outstandingTotal: existing.outstandingTotal + (delta.outstandingTotal ?? 0),
    outstandingCount: existing.outstandingCount + (delta.outstandingCount ?? 0),
    paymentTotal: existing.paymentTotal + (delta.paymentTotal ?? 0),
    paymentCount: existing.paymentCount + (delta.paymentCount ?? 0),
    updatedAt: timestamp
  });
}

export async function adjustOutstandingForInvoiceChange(
  ctx: WriteCtx,
  before: Doc<'invoices'> | null,
  after: Doc<'invoices'> | null
) {
  const beforeContribution = invoiceOutstandingContribution(before);
  const afterContribution = invoiceOutstandingContribution(after);
  const clinicId = after?.clinicId ?? before?.clinicId;
  if (!clinicId) {
    return;
  }

  await adjustCounter(
    ctx,
    { clinicId },
    {
      outstandingTotal: afterContribution.total - beforeContribution.total,
      outstandingCount: afterContribution.count - beforeContribution.count
    }
  );

  if (before?.dentistId) {
    await adjustCounter(
      ctx,
      { clinicId, dentistId: before.dentistId },
      {
        outstandingTotal: -beforeContribution.total,
        outstandingCount: -beforeContribution.count
      }
    );
  }

  if (after?.dentistId) {
    await adjustCounter(
      ctx,
      { clinicId, dentistId: after.dentistId },
      {
        outstandingTotal: afterContribution.total,
        outstandingCount: afterContribution.count
      }
    );
  }
}

async function getPaymentFact(
  ctx: ReadCtx,
  paymentId: Id<'payments'>
): Promise<Doc<'treasuryPaymentFacts'> | null> {
  return await ctx.db
    .query('treasuryPaymentFacts')
    .withIndex('by_payment', (q) => q.eq('paymentId', paymentId))
    .first();
}

async function adjustPaymentCountersForFactChange(
  ctx: WriteCtx,
  before: Doc<'treasuryPaymentFacts'> | null,
  after: Doc<'treasuryPaymentFacts'> | null
) {
  const beforeContribution = paymentContribution(before);
  const afterContribution = paymentContribution(after);
  const clinicId = after?.clinicId ?? before?.clinicId;
  if (!clinicId) {
    return;
  }

  await adjustCounter(
    ctx,
    { clinicId },
    {
      paymentTotal: afterContribution.total - beforeContribution.total,
      paymentCount: afterContribution.count - beforeContribution.count
    }
  );

  if (before?.dentistId) {
    await adjustCounter(
      ctx,
      { clinicId, dentistId: before.dentistId },
      {
        paymentTotal: -beforeContribution.total,
        paymentCount: -beforeContribution.count
      }
    );
  }

  if (after?.dentistId) {
    await adjustCounter(
      ctx,
      { clinicId, dentistId: after.dentistId },
      {
        paymentTotal: afterContribution.total,
        paymentCount: afterContribution.count
      }
    );
  }
}

export async function syncPaymentFactForPayment(
  ctx: WriteCtx,
  payment: Doc<'payments'>,
  invoiceArg?: Doc<'invoices'>
) {
  const invoice = invoiceArg ?? (await ctx.db.get(payment.invoiceId));
  if (!invoice) {
    return;
  }

  const patient = await ctx.db.get(invoice.patientId);
  const existing = await getPaymentFact(ctx, payment._id);
  const timestamp = Date.now();
  const next = {
    clinicId: payment.clinicId,
    paymentId: payment._id,
    invoiceId: payment.invoiceId,
    patientId: invoice.patientId,
    dentistId: invoice.dentistId,
    invoiceNumber: String(invoice.invoiceNumber),
    patientName: patient ? patientName(patient) : '',
    paidAt: payment.paidAt,
    effectiveAmount: payment.effectiveAmount,
    invoiceDeletedAt: invoice.deletedAt,
    updatedAt: timestamp
  };

  if (!existing) {
    const factId = await ctx.db.insert('treasuryPaymentFacts', next);
    const inserted = await ctx.db.get(factId);
    await adjustPaymentCountersForFactChange(ctx, null, inserted);
    return;
  }

  await ctx.db.patch(existing._id, next);
  const updated = await ctx.db.get(existing._id);
  await adjustPaymentCountersForFactChange(ctx, existing, updated);
}

export async function deletePaymentFactForPayment(
  ctx: WriteCtx,
  paymentId: Id<'payments'>
) {
  const existing = await getPaymentFact(ctx, paymentId);
  if (!existing) {
    return;
  }

  await adjustPaymentCountersForFactChange(ctx, existing, null);
  await ctx.db.delete(existing._id);
}

export async function syncPaymentFactsForInvoice(
  ctx: WriteCtx,
  invoice: Doc<'invoices'>
) {
  const facts = await ctx.db
    .query('treasuryPaymentFacts')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
    .collect();

  for (const fact of facts) {
    const payment = await ctx.db.get(fact.paymentId);
    if (!payment) {
      await deletePaymentFactForPayment(ctx, fact.paymentId);
      continue;
    }
    await syncPaymentFactForPayment(ctx, payment, invoice);
  }
}

export async function listPaymentFactsInPaidAtRange(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  startMs: number | null,
  endMs: number | null
): Promise<Doc<'treasuryPaymentFacts'>[]> {
  if (startMs !== null && endMs !== null) {
    return await ctx.db
      .query('treasuryPaymentFacts')
      .withIndex('by_clinic_paid_at', (q) =>
        q.eq('clinicId', clinicId).gte('paidAt', startMs).lte('paidAt', endMs)
      )
      .collect();
  }
  if (startMs !== null) {
    return await ctx.db
      .query('treasuryPaymentFacts')
      .withIndex('by_clinic_paid_at', (q) =>
        q.eq('clinicId', clinicId).gte('paidAt', startMs)
      )
      .collect();
  }
  if (endMs !== null) {
    return await ctx.db
      .query('treasuryPaymentFacts')
      .withIndex('by_clinic_paid_at', (q) =>
        q.eq('clinicId', clinicId).lte('paidAt', endMs)
      )
      .collect();
  }

  return await ctx.db
    .query('treasuryPaymentFacts')
    .withIndex('by_clinic_paid_at', (q) => q.eq('clinicId', clinicId))
    .collect();
}

export async function rebuildClinicFinancialAggregates(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>
) {
  const [counters, facts, states] = await Promise.all([
    ctx.db
      .query('financialCounters')
      .withIndex('by_clinic_scope', (q) => q.eq('clinicId', clinicId))
      .collect(),
    ctx.db
      .query('treasuryPaymentFacts')
      .withIndex('by_clinic_paid_at', (q) => q.eq('clinicId', clinicId))
      .collect(),
    ctx.db
      .query('financialAggregateStates')
      .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
      .collect()
  ]);

  await Promise.all(
    [...counters, ...facts, ...states].map((row) => ctx.db.delete(row._id))
  );

  const invoices = await ctx.db
    .query('invoices')
    .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
    .collect();
  for (const invoice of invoices) {
    await adjustOutstandingForInvoiceChange(ctx, null, invoice);
  }

  const payments = await ctx.db
    .query('payments')
    .withIndex('by_clinic_paid_at', (q) => q.eq('clinicId', clinicId))
    .collect();
  for (const payment of payments) {
    await syncPaymentFactForPayment(ctx, payment);
  }

  const timestamp = Date.now();
  await ctx.db.insert('financialAggregateStates', {
    clinicId,
    rebuiltAt: timestamp,
    updatedAt: timestamp
  });
}

export async function listDentistPaymentFactsInPaidAtRange(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  dentistId: Id<'dentists'>,
  startMs: number | null,
  endMs: number | null
): Promise<Doc<'treasuryPaymentFacts'>[]> {
  if (startMs !== null && endMs !== null) {
    return await ctx.db
      .query('treasuryPaymentFacts')
      .withIndex('by_clinic_dentist_paid_at', (q) =>
        q
          .eq('clinicId', clinicId)
          .eq('dentistId', dentistId)
          .gte('paidAt', startMs)
          .lte('paidAt', endMs)
      )
      .collect();
  }
  if (startMs !== null) {
    return await ctx.db
      .query('treasuryPaymentFacts')
      .withIndex('by_clinic_dentist_paid_at', (q) =>
        q
          .eq('clinicId', clinicId)
          .eq('dentistId', dentistId)
          .gte('paidAt', startMs)
      )
      .collect();
  }
  if (endMs !== null) {
    return await ctx.db
      .query('treasuryPaymentFacts')
      .withIndex('by_clinic_dentist_paid_at', (q) =>
        q
          .eq('clinicId', clinicId)
          .eq('dentistId', dentistId)
          .lte('paidAt', endMs)
      )
      .collect();
  }

  return await ctx.db
    .query('treasuryPaymentFacts')
    .withIndex('by_clinic_dentist_paid_at', (q) =>
      q.eq('clinicId', clinicId).eq('dentistId', dentistId)
    )
    .collect();
}
