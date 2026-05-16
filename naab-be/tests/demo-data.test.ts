import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import { createAuthedUser, makeTest } from './helpers';

interface DemoCredential {
  key: string;
  email: string;
  password: string;
  role: string;
  userId: Id<'users'>;
  name: string;
}

interface DemoSeedResult {
  clinicId: Id<'clinics'>;
  slug: string;
  clinicName: string | null;
  credentials: DemoCredential[];
  counts: Record<string, number>;
}

async function seedDemo(
  t: ReturnType<typeof makeTest>,
  args?: { reset?: boolean; slug?: string; password?: string }
): Promise<DemoSeedResult> {
  const operator = await createAuthedUser(t, {
    email: `operator-${crypto.randomUUID()}@example.com`,
    name: 'Demo Operator'
  });

  return (await operator.authed.action(
    api['internal/demoData'].seedDemoClinic,
    args ?? {}
  )) as DemoSeedResult;
}

function expectMinimumCounts(counts: Record<string, number>) {
  expect(counts.branches).toBe(3);
  expect(counts.staff).toBe(4);
  expect(counts.dentists).toBe(3);
  expect(counts.families).toBe(7);
  expect(counts.patients).toBe(30);
  expect(counts.treatments).toBe(18);
  expect(counts.allergies).toBe(15);
  expect(counts.patientAllergies).toBeGreaterThanOrEqual(15);
  expect(counts.medicines).toBe(15);
  expect(counts.prescriptions).toBe(18);
  expect(counts.treatmentPlans).toBe(18);
  expect(counts.visits).toBe(45);
  expect(counts.invoices).toBeGreaterThanOrEqual(25);
  expect(counts.payments).toBeGreaterThanOrEqual(30);
  expect(counts.stockItems).toBe(15);
  expect(counts.expenses).toBe(18);
  expect(counts.patientAttachments).toBe(15);
  expect(counts.reportJobs).toBe(15);
  expect(counts.savedFilters).toBe(15);
  expect(counts.notifications).toBe(15);
}

describe('demo data seed', () => {
  test('creates an Arabic-first customer demo clinic with minimum feature coverage', async () => {
    const t = makeTest();
    const seeded = await seedDemo(t);

    expect(seeded.slug).toBe('naab-demo-clinic');
    expect(seeded.clinicName).toBe('عيادة ناب التجريبية');
    expectMinimumCounts(seeded.counts);
    expect(seeded.credentials.map((credential) => credential.email).sort()).toEqual([
      'admin.demo@naab.test',
      'dentist.demo@naab.test',
      'owner.demo@naab.test',
      'reception.demo@naab.test'
    ]);
    expect(seeded.credentials.every((credential) => credential.password === 'NaabDemo2026!')).toBe(true);

    const snapshot = await t.run(async (ctx) => {
      const clinic = await ctx.db.get(seeded.clinicId);
      const subscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', seeded.clinicId))
        .unique();
      const members = await ctx.db
        .query('clinicMembers')
        .withIndex('by_clinic', (q) => q.eq('clinicId', seeded.clinicId))
        .collect();
      const roles = await Promise.all(members.map((member) => ctx.db.get(member.roleId)));
      const demoAuthChecks = await Promise.all(
        seeded.credentials.map(async (credential) => {
          const user = await ctx.db.get(credential.userId);
          const account = await ctx.db
            .query('authAccounts')
            .withIndex('providerAndAccountId', (q) =>
              q.eq('provider', 'password').eq('providerAccountId', credential.email)
            )
            .unique();
          const member = await ctx.db
            .query('clinicMembers')
            .withIndex('by_user_and_clinic', (q) =>
              q.eq('userId', credential.userId).eq('clinicId', seeded.clinicId)
            )
            .unique();
          const role = member ? await ctx.db.get(member.roleId) : null;

          return {
            email: credential.email,
            userId: credential.userId,
            userEmail: user?.email,
            userEmailVerified: typeof user?.emailVerificationTime === 'number',
            userArchived: typeof user?.archivedAt === 'number',
            accountUserId: account?.userId,
            accountEmailVerified: account?.emailVerified,
            memberStatus: member?.status,
            memberDeleted: typeof member?.deletedAt === 'number',
            roleName: role?.name
          };
        })
      );

      return {
        clinic,
        subscription,
        roles: roles.map((role) => role?.name).sort(),
        demoAuthChecks
      };
    });

    expect(snapshot.clinic?.name).toBe('عيادة ناب التجريبية');
    expect(snapshot.clinic?.currency).toBe('ILS');
    expect(snapshot.subscription?.plan).toBe('ENTERPRISE');
    expect(snapshot.subscription?.status).toBe('active');
    expect(snapshot.subscription?.source).toBe('manual');
    expect(snapshot.roles).toEqual([
      SYSTEM_ROLES.ADMIN,
      SYSTEM_ROLES.DENTIST,
      SYSTEM_ROLES.OWNER,
      SYSTEM_ROLES.RECEPTIONIST
    ].sort());
    for (const credential of seeded.credentials) {
      const check = snapshot.demoAuthChecks.find((item) => item.email === credential.email);
      expect(check).toMatchObject({
        email: credential.email,
        userId: credential.userId,
        userEmail: credential.email,
        userEmailVerified: true,
        userArchived: false,
        accountUserId: credential.userId,
        accountEmailVerified: credential.email,
        memberStatus: 'active',
        memberDeleted: false,
        roleName: credential.role
      });
    }
  });

  test('reset reseeding keeps one demo clinic and stable counts', async () => {
    const t = makeTest();
    const first = await seedDemo(t);
    const second = await seedDemo(t);

    expect(second.clinicId).toBe(first.clinicId);
    expectMinimumCounts(second.counts);

    const clinicsWithSlug = await t.run(async (ctx) => {
      const clinics = await ctx.db.query('clinics').collect();
      return clinics.filter((clinic) => clinic.slug === 'naab-demo-clinic');
    });

    expect(clinicsWithSlug).toHaveLength(1);
    expect(second.counts.patients).toBe(30);
    expect(second.counts.visits).toBe(45);
    expect(second.counts.reportJobs).toBe(15);
  });

  test('creates resolvable relationships, consistent billing aggregates, export files, and attachment URLs', async () => {
    const t = makeTest();
    const seeded = await seedDemo(t);
    const ownerCredential = seeded.credentials.find((credential) => credential.key === 'owner');
    expect(ownerCredential).toBeDefined();

    const integrity = await t.run(async (ctx) => {
      const errors: string[] = [];
      const clinicId = seeded.clinicId;
      const [
        patients,
        families,
        dentists,
        members,
        branches,
        treatments,
        treatmentPlans,
        visits,
        visitLines,
        visitStockItems,
        stockItems,
        invoices,
        payments,
        ledgers,
        prescriptions,
        prescriptionMedications,
        attachments,
        exportJobs
      ] = await Promise.all([
        ctx.db.query('patients').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('families').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('dentists').collect(),
        ctx.db.query('clinicMembers').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('branches').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('treatments').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('treatmentPlans').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('visits').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('visitToothTreatments').collect(),
        ctx.db.query('visitStockItems').collect(),
        ctx.db.query('stockItems').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('invoices').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('payments').collect(),
        ctx.db.query('patientLedger').collect(),
        ctx.db.query('prescriptions').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('prescriptionMedications').collect(),
        ctx.db.query('patientAttachments').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect(),
        ctx.db.query('exportJobs').withIndex('by_clinic', (q) => q.eq('clinicId', clinicId)).collect()
      ]);

      const patientIds = new Set(patients.map((patient) => patient._id));
      const familyIds = new Set(families.map((family) => family._id));
      const memberIds = new Set(members.map((member) => member._id));
      const dentistsInClinic = dentists.filter((dentist) => memberIds.has(dentist.memberId));
      const dentistIds = new Set(dentistsInClinic.map((dentist) => dentist._id));
      const branchIds = new Set(branches.map((branch) => branch._id));
      const treatmentIds = new Set(treatments.map((treatment) => treatment._id));
      const planIds = new Set(treatmentPlans.map((plan) => plan._id));
      const visitIds = new Set(visits.map((visit) => visit._id));
      const stockItemIds = new Set(stockItems.map((item) => item._id));

      for (const patient of patients) {
        if (patient.familyId && !familyIds.has(patient.familyId)) {
          errors.push(`patient ${patient._id} has missing family`);
        }
        if (patient.primaryDentistId && !dentistIds.has(patient.primaryDentistId)) {
          errors.push(`patient ${patient._id} has missing primary dentist`);
        }
      }

      for (const family of families) {
        if (family.headPatientId && !patientIds.has(family.headPatientId)) {
          errors.push(`family ${family._id} has missing head patient`);
        }
      }

      for (const plan of treatmentPlans) {
        if (!patientIds.has(plan.patientId)) errors.push(`plan ${plan._id} missing patient`);
        if (!dentistIds.has(plan.dentistId)) errors.push(`plan ${plan._id} missing dentist`);
      }

      for (const visit of visits) {
        if (!patientIds.has(visit.patientId)) errors.push(`visit ${visit._id} missing patient`);
        if (!dentistIds.has(visit.dentistId)) errors.push(`visit ${visit._id} missing dentist`);
        if (!branchIds.has(visit.branchId)) errors.push(`visit ${visit._id} missing branch`);
        if (visit.treatmentPlanId && !planIds.has(visit.treatmentPlanId)) {
          errors.push(`visit ${visit._id} missing treatment plan`);
        }
      }

      for (const line of visitLines.filter((line) => line.clinicId === clinicId)) {
        if (!visitIds.has(line.visitId)) errors.push(`visit line ${line._id} missing visit`);
        if (!treatmentIds.has(line.treatmentId)) errors.push(`visit line ${line._id} missing treatment`);
      }

      for (const item of visitStockItems.filter((item) => item.clinicId === clinicId)) {
        if (!visitIds.has(item.visitId)) errors.push(`visit stock ${item._id} missing visit`);
        if (!stockItemIds.has(item.stockItemId)) errors.push(`visit stock ${item._id} missing stock item`);
      }

      for (const prescription of prescriptions) {
        if (!patientIds.has(prescription.patientId)) {
          errors.push(`prescription ${prescription._id} missing patient`);
        }
        if (!dentistIds.has(prescription.dentistId)) {
          errors.push(`prescription ${prescription._id} missing dentist`);
        }
      }

      const prescriptionIds = new Set(prescriptions.map((prescription) => prescription._id));
      for (const medication of prescriptionMedications.filter((medication) => medication.clinicId === clinicId)) {
        if (!prescriptionIds.has(medication.prescriptionId)) {
          errors.push(`prescription medication ${medication._id} missing prescription`);
        }
      }

      const paymentsByInvoice = new Map<Id<'invoices'>, typeof payments>();
      for (const payment of payments.filter((payment) => payment.clinicId === clinicId)) {
        if (!patientIds.has(payment.patientId)) errors.push(`payment ${payment._id} missing patient`);
        if (!patientIds.has(payment.paidByPatientId)) errors.push(`payment ${payment._id} missing payer`);
        paymentsByInvoice.set(payment.invoiceId, [
          ...(paymentsByInvoice.get(payment.invoiceId) ?? []),
          payment
        ]);
      }

      for (const invoice of invoices) {
        if (!patientIds.has(invoice.patientId)) errors.push(`invoice ${invoice._id} missing patient`);
        if (!dentistIds.has(invoice.dentistId)) errors.push(`invoice ${invoice._id} missing dentist`);
        if (invoice.visitId && !visitIds.has(invoice.visitId)) errors.push(`invoice ${invoice._id} missing visit`);
        if (invoice.treatmentPlanId && !planIds.has(invoice.treatmentPlanId)) {
          errors.push(`invoice ${invoice._id} missing treatment plan`);
        }
        const paid = (paymentsByInvoice.get(invoice._id) ?? []).reduce(
          (sum, payment) => sum + payment.effectiveAmount,
          0
        );
        if (paid !== invoice.paidAmount) {
          errors.push(`invoice ${invoice._id} paid aggregate mismatch`);
        }
        if (invoice.paidAmount > invoice.totalAmount) {
          errors.push(`invoice ${invoice._id} is overpaid`);
        }
      }

      for (const patient of patients) {
        const patientInvoices = invoices.filter((invoice) => invoice.patientId === patient._id);
        const patientVisits = visits.filter((visit) => visit.patientId === patient._id);
        const patientLedgers = ledgers.filter((ledger) => ledger.patientId === patient._id);
        const totalInvoiced = patientInvoices.reduce((sum, invoice) => sum + invoice.totalAmount, 0);
        const totalPaid = patientInvoices.reduce((sum, invoice) => sum + invoice.paidAmount, 0);
        const totalUnpaid = patientInvoices.reduce(
          (sum, invoice) => sum + Math.max(invoice.totalAmount - invoice.paidAmount, 0),
          0
        );
        const balance = patientLedgers.reduce((sum, ledger) => sum + ledger.amount, 0);

        if (patient.totalInvoiced !== totalInvoiced) errors.push(`patient ${patient._id} invoice aggregate mismatch`);
        if (patient.totalPaid !== totalPaid) errors.push(`patient ${patient._id} paid aggregate mismatch`);
        if (patient.totalUnpaid !== totalUnpaid) errors.push(`patient ${patient._id} unpaid aggregate mismatch`);
        if (patient.balance !== balance) errors.push(`patient ${patient._id} balance mismatch`);
        if (patient.visitCount !== patientVisits.length) errors.push(`patient ${patient._id} visit count mismatch`);
      }

      const completedExportJobs = exportJobs.filter((job) => job.status === 'completed');
      for (const job of completedExportJobs) {
        if (!job.storageId) {
          errors.push(`completed export ${job._id} missing storage id`);
          continue;
        }
        const blob = await ctx.storage.get(job.storageId as Id<'_storage'>);
        if (!blob) {
          errors.push(`completed export ${job._id} missing storage blob`);
        }
      }

      return {
        errors,
        completedExportJobs: completedExportJobs.length,
        attachmentPatientId: attachments[0]?.patientId ?? null
      };
    });

    expect(integrity.errors).toEqual([]);
    expect(integrity.completedExportJobs).toBeGreaterThanOrEqual(10);
    expect(integrity.attachmentPatientId).not.toBeNull();

    const ownerAuthed = t.withIdentity({
      subject: ownerCredential!.userId,
      tokenIdentifier: `token|${ownerCredential!.userId}`
    });
    const attachments = await ownerAuthed.query(api.patientAttachments.listForPatient, {
      clinicId: seeded.clinicId,
      patientId: integrity.attachmentPatientId as Id<'patients'>
    });

    expect(attachments.length).toBeGreaterThan(0);
    expect(attachments[0]?.url).toContain('https://s3.test/signed/');
  });
});
