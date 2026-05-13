import { paginationOptsValidator } from 'convex/server';
import { v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import {
  clinicMutation,
  clinicQuery,
  type ClinicMutationCtx,
  type ClinicQueryCtx
} from './functions';
import { AppError, ERROR_CODES } from './lib/errors';
import { paymentMethodValidator } from './lib/clinical';
import { PERMISSIONS } from './lib/rbac/constants';
import { resolveDentistUser } from './model/authz/dentist';
import { requireDentistScopedAccess } from './model/authz/owned';
import {
  requireInvoice,
  requirePatient,
  requirePayment
} from './model/clinical/records';
import { assertAllowedInvoicePayer } from './model/billing/invoicePayer';
import { appendLedgerEntry } from './model/billing/ledger';
import { recomputeInvoice, recomputePatient } from './model/billing/recompute';
import { listLiveVisitsForPlan, patientName } from './model/clinical/common';
import {
  deletePaymentFactForPayment,
  syncPaymentFactForPayment
} from './model/financialAggregates';
import { notifyPaymentReceived } from './model/notifications';
import { buildInvoiceReadModel } from './model/readModels';

type PaymentEntryInput = {
  amount: number;
  method: Doc<'payments'>['method'];
  notes?: string;
  paidAt?: number;
};

type PaymentNotificationRecipient = {
  userId: Id<'users'>;
  dentist: Doc<'dentists'>;
};

async function requireReadableInvoice(
  ctx: ClinicQueryCtx,
  invoiceId: Id<'invoices'>
) {
  const invoice = await requireInvoice(ctx, ctx.clinicId, invoiceId);
  requireDentistScopedAccess(
    ctx,
    invoice.dentistId,
    PERMISSIONS.MY_INVOICES_READ,
    PERMISSIONS.OTHER_INVOICES_READ
  );

  return invoice;
}

function validatePaymentEntries(
  invoice: Doc<'invoices'>,
  entries: PaymentEntryInput[]
) {
  if (entries.length === 0) {
    throw new AppError(ERROR_CODES.INVALID_PAYMENT_AMOUNT);
  }

  const totalAmount = entries.reduce((sum, entry) => {
    if (!Number.isFinite(entry.amount) || entry.amount <= 0) {
      throw new AppError(ERROR_CODES.INVALID_PAYMENT_AMOUNT);
    }

    return sum + entry.amount;
  }, 0);

  if (invoice.paidAmount + totalAmount > invoice.totalAmount) {
    throw new AppError(ERROR_CODES.INVOICE_OVERPAYMENT);
  }

  return totalAmount;
}

async function notifyCreatedPayments(
  ctx: ClinicMutationCtx,
  invoice: Doc<'invoices'>,
  payments: { paymentId: Id<'payments'>; amount: number }[]
) {
  const recipients = await listPaymentNotificationRecipients(ctx, invoice);
  if (recipients.length === 0) {
    return;
  }

  const [clinic, patient] = await Promise.all([
    ctx.db.get(ctx.clinicId),
    ctx.db.get(invoice.patientId)
  ]);
  if (!clinic || !patient) {
    return;
  }

  const patientDisplayName = patientName(patient);
  await Promise.all(
    recipients.flatMap((recipient) =>
      payments.map((payment) =>
        notifyPaymentReceived(ctx, {
          userId: recipient.userId,
          clinicId: ctx.clinicId,
          actorUserId: ctx.userId,
          paymentId: payment.paymentId,
          invoiceId: invoice._id,
          patientId: patient._id,
          patientName: patientDisplayName,
          amount: payment.amount,
          commissionRate: recipient.dentist.commissionRate,
          clinicCurrency: clinic.currency
        })
      )
    )
  );
}

async function listPaymentNotificationRecipients(
  ctx: ClinicMutationCtx,
  invoice: Doc<'invoices'>
): Promise<PaymentNotificationRecipient[]> {
  const dentistIds = new Set<Id<'dentists'>>([invoice.dentistId]);

  if (invoice.treatmentPlanId) {
    const visits = await listLiveVisitsForPlan(ctx, invoice.treatmentPlanId);
    for (const visit of visits) {
      dentistIds.add(visit.dentistId);
    }
  }

  const resolvedDentists = await Promise.all(
    Array.from(dentistIds).map((dentistId) =>
      resolveDentistUser(ctx, dentistId)
    )
  );
  const recipientsByUser = new Map<Id<'users'>, PaymentNotificationRecipient>();

  for (const resolved of resolvedDentists) {
    if (!resolved || resolved.member.clinicId !== ctx.clinicId) {
      continue;
    }
    if (recipientsByUser.has(resolved.userId)) {
      continue;
    }

    recipientsByUser.set(resolved.userId, {
      userId: resolved.userId,
      dentist: resolved.dentist
    });
  }

  return Array.from(recipientsByUser.values());
}

async function createPaymentEntries(
  ctx: ClinicMutationCtx,
  invoice: Doc<'invoices'>,
  payer: Doc<'patients'>,
  entries: PaymentEntryInput[]
) {
  validatePaymentEntries(invoice, entries);

  const createdPayments: { paymentId: Id<'payments'>; amount: number }[] = [];
  for (const entry of entries) {
    const paymentId = await ctx.db.insert('payments', {
      clinicId: ctx.clinicId,
      invoiceId: invoice._id,
      patientId: invoice.patientId,
      paidByPatientId: payer._id,
      paidByPatientNameSnapshot: patientName(payer),
      amount: entry.amount,
      effectiveAmount: entry.amount,
      method: entry.method,
      notes: entry.notes,
      paidAt: entry.paidAt ?? Date.now(),
      createdBy: ctx.userId,
      createdAt: Date.now()
    });
    const payment = await ctx.db.get(paymentId);
    if (payment) {
      await syncPaymentFactForPayment(ctx, payment, invoice);
    }

    if (entry.method === 'credit') {
      await appendLedgerEntry(
        ctx,
        ctx.clinicId,
        payer._id,
        -entry.amount,
        'payment_credit',
        'payment',
        paymentId,
        ctx.userId
      );
    }

    createdPayments.push({ paymentId, amount: entry.amount });
  }

  await recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId);
  await Promise.all([
    recomputePatient(ctx, ctx.clinicId, invoice.patientId),
    payer._id === invoice.patientId
      ? Promise.resolve()
      : recomputePatient(ctx, ctx.clinicId, payer._id)
  ]);
  await notifyCreatedPayments(ctx, invoice, createdPayments);

  return createdPayments.map((payment) => payment.paymentId);
}

async function buildPaymentMutationResponse<TExtra extends object>(
  ctx: ClinicMutationCtx,
  invoiceId: Id<'invoices'>,
  extra: TExtra
) {
  const invoice = await requireInvoice(ctx, ctx.clinicId, invoiceId);

  return {
    ...extra,
    invoice: await buildInvoiceReadModel(ctx, invoice)
  };
}

export const listForInvoice = clinicQuery({
  args: {
    invoiceId: v.id('invoices')
  },
  handler: async (ctx, args) => {
    const invoice = await requireReadableInvoice(ctx, args.invoiceId);

    return await ctx.db
      .query('payments')
      .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
      .collect();
  }
});

export const listPageForInvoice = clinicQuery({
  args: {
    invoiceId: v.id('invoices'),
    paginationOpts: paginationOptsValidator
  },
  handler: async (ctx, args) => {
    const invoice = await requireReadableInvoice(ctx, args.invoiceId);

    return await ctx.db
      .query('payments')
      .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
      .order('desc')
      .paginate(args.paginationOpts);
  }
});

export const create = clinicMutation({
  args: {
    invoiceId: v.id('invoices'),
    paidByPatientId: v.id('patients'),
    amount: v.number(),
    method: paymentMethodValidator,
    notes: v.optional(v.string()),
    paidAt: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const invoice = await requireInvoice(ctx, ctx.clinicId, args.invoiceId);
    requireDentistScopedAccess(
      ctx,
      invoice.dentistId,
      PERMISSIONS.MY_INVOICES_UPDATE,
      PERMISSIONS.OTHER_INVOICES_UPDATE
    );
    const payer = await requirePatient(ctx, ctx.clinicId, args.paidByPatientId);
    await assertAllowedInvoicePayer(
      ctx,
      ctx.clinicId,
      invoice,
      args.paidByPatientId
    );
    const paymentIds = await createPaymentEntries(ctx, invoice, payer, [
      {
        amount: args.amount,
        method: args.method,
        notes: args.notes,
        paidAt: args.paidAt
      }
    ]);
    const paymentId = paymentIds[0];
    if (!paymentId) {
      throw new AppError(ERROR_CODES.INVALID_PAYMENT_AMOUNT);
    }

    return await buildPaymentMutationResponse(ctx, invoice._id, { paymentId });
  }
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
  handler: async (ctx, args) => {
    const invoice = await requireInvoice(ctx, ctx.clinicId, args.invoiceId);
    requireDentistScopedAccess(
      ctx,
      invoice.dentistId,
      PERMISSIONS.MY_INVOICES_UPDATE,
      PERMISSIONS.OTHER_INVOICES_UPDATE
    );
    const payer = await requirePatient(ctx, ctx.clinicId, args.paidByPatientId);
    await assertAllowedInvoicePayer(
      ctx,
      ctx.clinicId,
      invoice,
      args.paidByPatientId
    );
    const paymentIds = await createPaymentEntries(
      ctx,
      invoice,
      payer,
      args.entries
    );

    return await buildPaymentMutationResponse(ctx, invoice._id, { paymentIds });
  }
});

export const update = clinicMutation({
  args: {
    paymentId: v.id('payments'),
    amount: v.number()
  },
  handler: async (ctx, args) => {
    const payment = await requirePayment(ctx, ctx.clinicId, args.paymentId);
    const invoice = await requireInvoice(ctx, ctx.clinicId, payment.invoiceId);
    requireDentistScopedAccess(
      ctx,
      invoice.dentistId,
      PERMISSIONS.MY_INVOICES_UPDATE,
      PERMISSIONS.OTHER_INVOICES_UPDATE
    );

    if (!Number.isFinite(args.amount) || args.amount <= 0) {
      throw new AppError(ERROR_CODES.INVALID_PAYMENT_AMOUNT);
    }

    const refunds = await ctx.db
      .query('paymentRefunds')
      .withIndex('by_payment', (q) => q.eq('paymentId', payment._id))
      .collect();
    const refundedAmount = refunds.reduce(
      (sum, refund) => sum + refund.amount,
      0
    );
    const effectiveAmount = args.amount - refundedAmount;
    if (effectiveAmount < 0) {
      throw new AppError(ERROR_CODES.INVALID_PAYMENT_AMOUNT);
    }

    const invoicePayments = await ctx.db
      .query('payments')
      .withIndex('by_invoice', (q) => q.eq('invoiceId', invoice._id))
      .collect();
    const paidEffectiveSum = invoicePayments.reduce(
      (sum, row) => sum + row.effectiveAmount,
      0
    );
    const nextPaidEffective =
      paidEffectiveSum - payment.effectiveAmount + effectiveAmount;
    if (nextPaidEffective > invoice.totalAmount) {
      throw new AppError(ERROR_CODES.INVOICE_OVERPAYMENT);
    }

    const delta = args.amount - payment.amount;

    await ctx.db.patch(payment._id, {
      amount: args.amount,
      effectiveAmount
    });
    const updatedPayment = await ctx.db.get(payment._id);
    if (updatedPayment) {
      await syncPaymentFactForPayment(ctx, updatedPayment, invoice);
    }

    if (payment.method === 'credit' && delta !== 0) {
      await appendLedgerEntry(
        ctx,
        ctx.clinicId,
        payment.paidByPatientId,
        -delta,
        'manual_adjustment',
        'payment_adjustment',
        payment._id,
        ctx.userId
      );
    }

    await recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId);
    await Promise.all([
      recomputePatient(ctx, ctx.clinicId, invoice.patientId),
      payment.paidByPatientId === invoice.patientId
        ? Promise.resolve()
        : recomputePatient(ctx, ctx.clinicId, payment.paidByPatientId)
    ]);

    return await buildPaymentMutationResponse(ctx, invoice._id, {
      paymentId: payment._id
    });
  }
});

export const remove = clinicMutation({
  args: {
    paymentId: v.id('payments')
  },
  handler: async (ctx, args) => {
    const payment = await requirePayment(ctx, ctx.clinicId, args.paymentId);
    const invoice = await requireInvoice(ctx, ctx.clinicId, payment.invoiceId);
    requireDentistScopedAccess(
      ctx,
      invoice.dentistId,
      PERMISSIONS.MY_INVOICES_UPDATE,
      PERMISSIONS.OTHER_INVOICES_UPDATE
    );

    if (payment.method === 'credit') {
      await appendLedgerEntry(
        ctx,
        ctx.clinicId,
        payment.paidByPatientId,
        payment.effectiveAmount,
        'refund_credit',
        'payment',
        payment._id,
        ctx.userId
      );
    }

    await deletePaymentFactForPayment(ctx, payment._id);
    await ctx.db.delete(payment._id);
    await recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId);
    await Promise.all([
      recomputePatient(ctx, ctx.clinicId, invoice.patientId),
      payment.paidByPatientId === invoice.patientId
        ? Promise.resolve()
        : recomputePatient(ctx, ctx.clinicId, payment.paidByPatientId)
    ]);

    return await buildPaymentMutationResponse(ctx, invoice._id, {
      paymentId: payment._id
    });
  }
});
