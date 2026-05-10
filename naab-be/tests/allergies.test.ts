import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { bootstrapClinic, makeTest } from './helpers';

describe('allergies - list', () => {
  test('applies serialized advanced filters on top of search and tab filters', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.allergies.create, {
      clinicId,
      name: 'Penicillin',
      description: 'Medication reaction',
      dangerLevel: 'danger'
    });
    await owner.authed.mutation(api.allergies.create, {
      clinicId,
      name: 'Latex',
      description: 'Glove sensitivity',
      dangerLevel: 'normal'
    });

    const result = await owner.authed.query(api.allergies.list, {
      clinicId,
      dangerLevel: 'danger',
      search: 'pen',
      filter: JSON.stringify({
        kind: 'group',
        op: 'and',
        children: [
          {
            kind: 'rule',
            field: 'description',
            operator: 'contains',
            value: 'reaction'
          }
        ]
      })
    });

    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      name: 'Penicillin',
      dangerLevel: 'danger'
    });
  });
});

describe('patientAllergies - listForPatient', () => {
  test('returns live allergy rows with hydrated allergy details', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Hydrated Patient'
    });
    const allergy = await owner.authed.mutation(api.allergies.create, {
      clinicId,
      name: 'Penicillin',
      description: 'Medication reaction',
      dangerLevel: 'danger'
    });

    await owner.authed.mutation(api.patientAllergies.setForPatient, {
      clinicId,
      patientId: patient.id,
      allergyIds: [allergy.id]
    });

    const result = await owner.authed.query(api.patientAllergies.listForPatient, {
      clinicId,
      patientId: patient.id
    });

    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      allergyId: allergy.id,
      name: 'Penicillin',
      description: 'Medication reaction',
      dangerLevel: 'danger'
    });
  });
});
