import type {
  CreateVisitRequest,
  VisitResponse
} from '@/lib/convex/data/visits';
import { describe, expect, test } from 'bun:test';
import {
  EMPTY_PENDING,
  computeInvoicesRefetchAfterFirstTreatment,
  getCreateVisitUpdateBody,
  normalizeVisitPriceOverrides,
  reconcileSyncedChanges,
  subtractSyncedChanges,
  upsertPendingVisitUpdate
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import type {
  PendingChanges,
  PendingTreatmentAdd
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';

function createVisitRequest(
  overrides: Partial<CreateVisitRequest> = {}
): CreateVisitRequest {
  return {
    patientId: 'patient-1',
    dentistId: 'dentist-1',
    branchId: 'branch-1',
    treatmentPriceOverrides: {},
    scheduledAt: null,
    endTime: null,
    dentition: 'adult',
    ...overrides
  };
}

function pending(overrides: Partial<PendingChanges> = {}): PendingChanges {
  return {
    ...EMPTY_PENDING,
    ...overrides
  };
}

function treatmentAdd(
  overrides: Partial<PendingTreatmentAdd> = {}
): PendingTreatmentAdd {
  return {
    tempId: 'temp-treatment-1',
    visitId: 'visit-1',
    body: {
      toothNumber: 11,
      treatmentId: 'treatment-1',
      priceOverride: null
    },
    ...overrides
  };
}

describe('patient detail teeth diagram pending changes', () => {
  test('normalizes visit price overrides before comparing visit updates', () => {
    expect(
      normalizeVisitPriceOverrides({
        treatmentA: 120,
        treatmentB: -20,
        treatmentC: Number.NaN
      })
    ).toEqual({ treatmentA: 120 });

    expect(
      getCreateVisitUpdateBody(
        createVisitRequest({
          treatmentPriceOverrides: {
            treatmentA: 120,
            treatmentB: -20
          }
        }),
        createVisitRequest({ treatmentPriceOverrides: { treatmentA: 100 } })
      )
    ).toEqual({ treatmentPriceOverrides: { treatmentA: 120 } });
  });

  test('upserts visit updates without dropping existing update fields', () => {
    expect(
      upsertPendingVisitUpdate(
        [{ visitId: 'visit-1', data: { title: 'Old title' } }],
        { visitId: 'visit-1', data: { notes: 'New note' } }
      )
    ).toEqual([
      {
        visitId: 'visit-1',
        data: { title: 'Old title', notes: 'New note' }
      }
    ]);
  });

  test('subtracts synced changes by stable pending keys', () => {
    expect(
      subtractSyncedChanges(
        pending({
          addTreatments: [
            treatmentAdd({ tempId: 'temp-treatment-1' }),
            treatmentAdd({ tempId: 'temp-treatment-2' })
          ],
          removeTreatmentIds: ['treatment-a', 'treatment-b']
        }),
        pending({
          addTreatments: [treatmentAdd({ tempId: 'temp-treatment-1' })],
          removeTreatmentIds: ['treatment-a']
        })
      )
    ).toMatchObject({
      addTreatments: [expect.objectContaining({ tempId: 'temp-treatment-2' })],
      removeTreatmentIds: ['treatment-b']
    });
  });

  test('reconciles synced temp visit IDs and preserves later edits as real visit updates', () => {
    const syncedVisit = createVisitRequest({
      title: 'Original plan',
      scheduledAt: '2026-05-11T09:00:00.000Z'
    });
    const currentVisit = createVisitRequest({
      title: 'Updated plan',
      scheduledAt: '2026-05-11T10:00:00.000Z'
    });

    expect(
      reconcileSyncedChanges(
        pending({
          createVisits: [{ tempId: 'temp-visit-1', data: currentVisit }],
          addTreatments: [treatmentAdd({ visitId: 'temp-visit-1' })]
        }),
        pending({
          createVisits: [{ tempId: 'temp-visit-1', data: syncedVisit }]
        }),
        new Map([['temp-visit-1', 'visit-1']])
      )
    ).toMatchObject({
      createVisits: [],
      addTreatments: [
        expect.objectContaining({
          visitId: 'visit-1'
        })
      ],
      updateVisits: [
        {
          visitId: 'visit-1',
          data: {
            title: 'Updated plan',
            scheduledAt: '2026-05-11T10:00:00.000Z'
          }
        }
      ]
    });
  });

  test('requests invoice refetch only when adding the first treatment to a visit', () => {
    expect(
      computeInvoicesRefetchAfterFirstTreatment(
        pending(),
        [treatmentAdd({ visitId: 'temp-visit-1' })],
        []
      )
    ).toBe(true);

    expect(
      computeInvoicesRefetchAfterFirstTreatment(
        pending(),
        [treatmentAdd({ visitId: 'visit-1' })],
        [
          {
            id: 'visit-1',
            toothTreatments: [{ id: 'existing-treatment' }]
          } as VisitResponse
        ]
      )
    ).toBe(false);

    expect(
      computeInvoicesRefetchAfterFirstTreatment(
        pending({ removeTreatmentIds: ['existing-treatment'] }),
        [treatmentAdd({ visitId: 'visit-1' })],
        [
          {
            id: 'visit-1',
            toothTreatments: [{ id: 'existing-treatment' }]
          } as VisitResponse
        ]
      )
    ).toBe(true);
  });
});
