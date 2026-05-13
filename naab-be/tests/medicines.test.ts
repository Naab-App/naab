import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { bootstrapClinic, expectAppErrorCode, makeTest } from './helpers';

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

    const fetched = await owner.authed.query(api.medicines.get, {
      clinicId,
      medicineId: created.id
    });
    expect(fetched).toMatchObject({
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

    const templateId = await t.run(async (ctx) => {
      const timestamp = Date.now();
      const nextTemplateId = await ctx.db.insert('prescriptionTemplates', {
        clinicId,
        name: 'Pain bundle',
        searchText: 'Pain bundle Paracetamol 500mg Ibuprofen 200mg',
        createdAt: timestamp,
        updatedAt: timestamp
      });

      await ctx.db.insert('prescriptionTemplateMedications', {
        clinicId,
        templateId: nextTemplateId,
        drugName: 'Paracetamol',
        dosage: '500mg',
        sortOrder: 0,
        createdAt: timestamp,
        updatedAt: timestamp
      });
      await ctx.db.insert('prescriptionTemplateMedications', {
        clinicId,
        templateId: nextTemplateId,
        drugName: 'Ibuprofen',
        dosage: '200mg',
        sortOrder: 1,
        createdAt: timestamp,
        updatedAt: timestamp
      });

      return nextTemplateId;
    });

    const searched = await owner.authed.query(api.medicines.list, {
      clinicId,
      search: 'ibuprofen'
    });
    expect(searched.data.map((medicine) => medicine.id)).toContain(templateId);

    const suggestions = await owner.authed.query(
      api.medicines.listSuggestions,
      {
        clinicId
      }
    );
    expect(suggestions.data.map((item) => item.drugName)).toEqual([
      'Ibuprofen',
      'Paracetamol'
    ]);
  });

  test('filters medicines added in the last week', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const timestamp = Date.now();
    const eightDaysAgo = timestamp - 8 * 24 * 60 * 60 * 1000;
    const sixDaysAgo = timestamp - 6 * 24 * 60 * 60 * 1000;

    const { olderTemplateId, recentTemplateId } = await t.run(async (ctx) => {
      const nextOlderTemplateId = await ctx.db.insert('prescriptionTemplates', {
        clinicId,
        name: 'Older medicine',
        createdAt: eightDaysAgo,
        updatedAt: timestamp
      });
      const nextRecentTemplateId = await ctx.db.insert(
        'prescriptionTemplates',
        {
          clinicId,
          name: 'Recent medicine',
          createdAt: sixDaysAgo,
          updatedAt: timestamp
        }
      );

      await ctx.db.insert('prescriptionTemplateMedications', {
        clinicId,
        templateId: nextOlderTemplateId,
        drugName: 'Older medicine',
        sortOrder: 0,
        createdAt: eightDaysAgo,
        updatedAt: timestamp
      });
      await ctx.db.insert('prescriptionTemplateMedications', {
        clinicId,
        templateId: nextRecentTemplateId,
        drugName: 'Recent medicine',
        sortOrder: 0,
        createdAt: sixDaysAgo,
        updatedAt: timestamp
      });

      return {
        olderTemplateId: nextOlderTemplateId,
        recentTemplateId: nextRecentTemplateId
      };
    });

    const recentlyAdded = await owner.authed.query(api.medicines.list, {
      clinicId,
      tab: 'recently'
    });

    expect(recentlyAdded.data.map((medicine) => medicine.id)).toEqual([
      recentTemplateId
    ]);
    expect(recentlyAdded.data.map((medicine) => medicine.id)).not.toContain(
      olderTemplateId
    );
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

    const medications = await t.run(async (ctx) => {
      return await ctx.db
        .query('prescriptionTemplateMedications')
        .withIndex('by_template', (q) =>
          q.eq('templateId', created.id as never)
        )
        .collect();
    });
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

    const removed = await owner.authed.mutation(api.medicines.remove, {
      clinicId,
      medicineId: created.id
    });
    expect(removed.medicineId).toBe(created.id);

    const listed = await owner.authed.query(api.medicines.list, { clinicId });
    expect(listed.data.map((medicine) => medicine.id)).not.toContain(
      created.id
    );

    try {
      await owner.authed.query(api.medicines.get, {
        clinicId,
        medicineId: created.id
      });
      throw new Error('expected removed medicine lookup to fail');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.MEDICINE_TEMPLATE_NOT_FOUND);
    }
  });
});
