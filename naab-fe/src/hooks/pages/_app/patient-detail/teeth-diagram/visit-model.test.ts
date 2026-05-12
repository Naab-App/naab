import type { VisitResponse } from '@/lib/convex/data/visits';
import { describe, expect, test } from 'bun:test';
import {
  EMPTY_PENDING,
  type PendingChanges
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import {
  buildOptimisticVisits,
  compareTreatmentCatalogNewestFirst,
  createPendingStockItem,
  createPendingToothTreatment,
  getVisitDentition,
  pickFallbackVisitWhenCurrentMissing,
  sortToothTreatmentsByAssignmentOrder
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';

function visit(overrides: Partial<VisitResponse>): VisitResponse {
  return {
    id: 'visit-1',
    scheduledAt: null,
    createdAt: '2026-05-11T09:00:00.000Z',
    treatmentPlanId: null,
    treatmentPriceOverrides: {},
    toothTreatments: [],
    stockItems: [],
    totalPrice: 0,
    ...overrides
  } as VisitResponse;
}

function pending(overrides: Partial<PendingChanges> = {}): PendingChanges {
  return {
    ...EMPTY_PENDING,
    ...overrides
  };
}

describe('patient detail teeth diagram visit model', () => {
  test('sorts treatment catalog by newest created date then updated date', () => {
    const sorted = [
      {
        id: 'old-updated',
        name: 'Old Updated',
        color: '#111111',
        price: '10',
        createdAt: '2026-05-10T09:00:00.000Z',
        updatedAt: '2026-05-11T11:00:00.000Z'
      },
      {
        id: 'new',
        name: 'New',
        color: '#222222',
        price: '20',
        createdAt: '2026-05-11T09:00:00.000Z',
        updatedAt: '2026-05-11T09:00:00.000Z'
      }
    ].sort(compareTreatmentCatalogNewestFirst);

    expect(sorted.map((item) => item.id)).toEqual(['new', 'old-updated']);
  });

  test('creates pending tooth treatments from snapshots before falling back to catalog data', () => {
    expect(
      createPendingToothTreatment({
        pendingTreatment: {
          tempId: 'temp-treatment-1',
          visitId: 'temp-visit-1',
          body: {
            toothNumber: 11,
            treatmentId: 'treatment-1',
            priceOverride: 75
          },
          treatmentSnapshot: {
            name: 'Snapshot treatment',
            color: '#abcdef',
            code: 'SNAP',
            price: '50'
          }
        },
        visitId: 'visit-1',
        treatmentsCatalogMap: new Map([
          [
            'treatment-1',
            {
              id: 'treatment-1',
              name: 'Catalog treatment',
              color: '#111111',
              price: '120'
            }
          ]
        ]),
        nowIso: '2026-05-11T10:00:00.000Z'
      })
    ).toMatchObject({
      id: 'temp-treatment-1',
      visitId: 'visit-1',
      toothNumber: 11,
      treatmentName: 'Snapshot treatment',
      treatmentColor: '#abcdef',
      treatmentCode: 'SNAP',
      catalogPrice: 50,
      priceOverride: 75,
      effectivePrice: 75
    });
  });

  test('creates pending stock items with normalized quantities', () => {
    expect(
      createPendingStockItem(
        {
          tempId: 'temp-stock-1',
          visitId: 'visit-1',
          stockItemId: 'stock-1',
          stockItemName: 'Gauze',
          stockItemImageUrl: null,
          quantity: 2.5
        },
        'visit-2',
        '2026-05-11T10:00:00.000Z'
      )
    ).toMatchObject({
      id: 'temp-stock-1',
      visitId: 'visit-2',
      stockItemId: 'stock-1',
      quantity: 2.5
    });
  });

  test('sorts tooth treatments by assignment order', () => {
    const sorted = sortToothTreatmentsByAssignmentOrder([
      {
        id: 'second',
        createdAt: '2026-05-11T10:00:00.000Z',
        updatedAt: '2026-05-11T10:00:00.000Z'
      },
      {
        id: 'first',
        createdAt: '2026-05-11T09:00:00.000Z',
        updatedAt: '2026-05-11T09:00:00.000Z'
      }
    ] as VisitResponse['toothTreatments']);

    expect(sorted.map((item) => item.id)).toEqual(['first', 'second']);
  });

  test('picks a fallback visit in the same treatment plan before using earliest visible visit', () => {
    expect(
      pickFallbackVisitWhenCurrentMissing(
        'hidden-plan-visit',
        [
          visit({
            id: 'visible-other',
            treatmentPlanId: null,
            scheduledAt: '2026-05-11T08:00:00.000Z'
          }),
          visit({
            id: 'visible-plan',
            treatmentPlanId: 'plan-1',
            scheduledAt: '2026-05-11T12:00:00.000Z'
          })
        ],
        [
          visit({ id: 'hidden-plan-visit', treatmentPlanId: 'plan-1' }),
          visit({ id: 'visible-plan', treatmentPlanId: 'plan-1' })
        ]
      )
    ).toBe('visible-plan');

    expect(
      pickFallbackVisitWhenCurrentMissing(
        'missing-no-plan',
        [
          visit({
            id: 'later',
            scheduledAt: '2026-05-11T12:00:00.000Z'
          }),
          visit({
            id: 'earlier',
            scheduledAt: '2026-05-11T08:00:00.000Z'
          })
        ],
        []
      )
    ).toBe('earlier');
  });

  test('defaults missing visit dentition to adult', () => {
    expect(getVisitDentition({ dentition: null })).toBe('adult');
    expect(getVisitDentition({ dentition: 'child' })).toBe('child');
  });

  test('builds optimistic visits with pending temp visits and duplicate treatment protection', () => {
    const visits = buildOptimisticVisits({
      serverVisits: [
        visit({
          id: 'visit-1',
          patientId: 'patient-1',
          dentistId: 'dentist-1',
          branchId: 'branch-1',
          toothTreatments: [
            {
              id: 'existing-treatment',
              visitId: 'visit-1',
              toothNumber: 11,
              treatmentId: 'treatment-1',
              treatmentName: 'Existing treatment',
              treatmentColor: '#111111',
              treatmentCode: null,
              catalogPrice: 50,
              priceOverride: null,
              effectivePrice: 50,
              createdAt: '2026-05-11T09:00:00.000Z',
              updatedAt: '2026-05-11T09:00:00.000Z'
            }
          ]
        })
      ],
      previousVisits: null,
      pendingChanges: pending({
        createVisits: [
          {
            tempId: 'temp-visit-1',
            data: {
              patientId: 'patient-1',
              dentistId: 'dentist-1',
              branchId: 'branch-1',
              treatmentPriceOverrides: {},
              scheduledAt: '2026-05-11T10:00:00.000Z',
              endTime: '2026-05-11T10:15:00.000Z',
              dentition: 'adult'
            }
          }
        ],
        addTreatments: [
          {
            tempId: 'duplicate-treatment',
            visitId: 'visit-1',
            body: {
              toothNumber: 11,
              treatmentId: 'treatment-1',
              priceOverride: null
            }
          },
          {
            tempId: 'temp-treatment-1',
            visitId: 'temp-visit-1',
            body: {
              toothNumber: 12,
              treatmentId: 'treatment-2',
              priceOverride: 75
            }
          }
        ]
      }),
      savingSnapshot: null,
      syncCompleted: false,
      createdVisitIdsByTempId: new Map(),
      treatmentsCatalogMap: new Map([
        [
          'treatment-1',
          {
            id: 'treatment-1',
            name: 'Existing catalog',
            color: '#111111',
            price: '50'
          }
        ],
        [
          'treatment-2',
          {
            id: 'treatment-2',
            name: 'New catalog',
            color: '#222222',
            price: '70'
          }
        ]
      ]),
      dentistOptions: [
        {
          id: 'dentist-1',
          isArchived: false,
          user: { name: 'Dr Demo' }
        }
      ],
      patientDefaultDentition: 'adult',
      nowIso: () => '2026-05-11T10:00:00.000Z'
    });

    expect(visits).toHaveLength(2);
    expect(visits[0]?.toothTreatments.map((item) => item.id)).toEqual([
      'existing-treatment'
    ]);
    expect(visits[1]).toMatchObject({
      id: 'temp-visit-1',
      status: 'scheduled',
      dentistName: 'Dr Demo',
      totalPrice: 75,
      toothTreatments: [
        expect.objectContaining({
          id: 'temp-treatment-1',
          treatmentName: 'New catalog',
          effectivePrice: 75
        })
      ]
    });
  });
});
