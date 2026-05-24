import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  bootstrapClinic,
  expectRejectedWithCode,
  makeTest
} from './helpers';

const DAY_MS = 24 * 60 * 60 * 1000;
type TestCtx = ReturnType<typeof makeTest>;

async function seedMedicineTemplate(
  t: TestCtx,
  clinicId: Id<'clinics'>,
  name: string,
  createdAt: number,
  updatedAt: number
): Promise<Id<'prescriptionTemplates'>> {
  return t.run(async (ctx) => {
    const templateId = await ctx.db.insert('prescriptionTemplates', {
      clinicId,
      name,
      createdAt,
      updatedAt
    });
    await ctx.db.insert('prescriptionTemplateMedications', {
      clinicId,
      templateId,
      drugName: name,
      sortOrder: 0,
      createdAt,
      updatedAt
    });
    return templateId;
  });
}

describe('medicines', () => {
  test('creates, gets, and lists a medicine', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.medicines.create, {
      clinicId,
      drugName: '  Amoxicillin  ',
      dosage: '500mg',
      route: 'Oral',
      frequency: 'Twice daily',
      duration: '7 days',
      specialInstructions: 'After meals'
    });

    expect(created).toMatchObject({
      name: 'Amoxicillin',
      dosage: '500mg',
      route: 'Oral',
      medicationCount: 1
    });

    expect(
      await owner.authed.query(api.medicines.get, {
        clinicId,
        medicineId: created.id
      })
    ).toMatchObject({
      id: created.id,
      name: 'Amoxicillin',
      frequency: 'Twice daily'
    });

    const listed = await owner.authed.query(api.medicines.list, {
      clinicId,
      sortBy: 'name',
      sortOrder: 'asc'
    });
    expect(listed.data.map((medicine) => medicine.id)).toContain(created.id);
  });

  test('searches across secondary medications and lists suggestions', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const templateMeds = [
      { drugName: 'Paracetamol', dosage: '500mg', sortOrder: 0 },
      { drugName: 'Ibuprofen', dosage: '200mg', sortOrder: 1 }
    ];

    const templateId = await t.run(async (ctx) => {
      const timestamp = Date.now();
      const id = await ctx.db.insert('prescriptionTemplates', {
        clinicId,
        name: 'Pain bundle',
        searchText: 'Pain bundle Paracetamol 500mg Ibuprofen 200mg',
        createdAt: timestamp,
        updatedAt: timestamp
      });
      for (const med of templateMeds) {
        await ctx.db.insert('prescriptionTemplateMedications', {
          clinicId,
          templateId: id,
          ...med,
          createdAt: timestamp,
          updatedAt: timestamp
        });
      }
      return id;
    });

    const searched = await owner.authed.query(api.medicines.list, {
      clinicId,
      search: 'ibuprofen'
    });
    expect(searched.data.map((medicine) => medicine.id)).toContain(templateId);

    const suggestions = await owner.authed.query(api.medicines.listSuggestions, {
      clinicId
    });
    expect(suggestions.data.map((item) => item.drugName)).toEqual(
      expect.arrayContaining(['Ibuprofen', 'Paracetamol'])
    );
    expect(suggestions.data.length).toBeGreaterThanOrEqual(2);
  });

  test('filters medicines added in the last week', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const now = Date.now();
    const [olderTemplateId, recentTemplateId] = await Promise.all([
      seedMedicineTemplate(t, clinicId, 'Older medicine', now - 8 * DAY_MS, now),
      seedMedicineTemplate(t, clinicId, 'Recent medicine', now - 6 * DAY_MS, now)
    ]);

    const recentlyAdded = await owner.authed.query(api.medicines.list, {
      clinicId,
      tab: 'recently'
    });
    const ids = recentlyAdded.data.map((medicine) => medicine.id);
    expect(ids).toContain(recentTemplateId);
    expect(ids).not.toContain(olderTemplateId);
  });

  test('updating a medicine replaces prior template medications with the frontend shape', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.medicines.create, {
      clinicId,
      drugName: 'Azithromycin'
    });

    await t.run(async (ctx) => {
      const timestamp = Date.now();
      await ctx.db.insert('prescriptionTemplateMedications', {
        clinicId,
        templateId: created.id as never,
        drugName: 'Legacy extra medication',
        dosage: '5mg',
        sortOrder: 1,
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    const updated = await owner.authed.mutation(api.medicines.update, {
      clinicId,
      medicineId: created.id,
      drugName: 'Clindamycin',
      dosage: '300mg',
      route: 'Oral',
      frequency: 'Three times daily',
      duration: '5 days',
      specialInstructions: 'With water'
    });

    expect(updated).toMatchObject({
      id: created.id,
      name: 'Clindamycin',
      dosage: '300mg',
      medicationCount: 1
    });

    const medications = await t.run((ctx) =>
      ctx.db
        .query('prescriptionTemplateMedications')
        .withIndex('by_template', (q) => q.eq('templateId', created.id as never))
        .collect()
    );
    expect(medications).toHaveLength(1);
    expect(medications[0]?.drugName).toBe('Clindamycin');
  });

  test('soft-deletes removed medicines and rejects later reads', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.medicines.create, {
      clinicId,
      drugName: 'Metronidazole'
    });

    expect(
      (await owner.authed.mutation(api.medicines.remove, {
        clinicId,
        medicineId: created.id
      })).medicineId
    ).toBe(created.id);

    const listed = await owner.authed.query(api.medicines.list, { clinicId });
    expect(listed.data.map((medicine) => medicine.id)).not.toContain(created.id);

    await expectRejectedWithCode(
      owner.authed.query(api.medicines.get, {
        clinicId,
        medicineId: created.id
      }),
      ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND
    );
  });
});
