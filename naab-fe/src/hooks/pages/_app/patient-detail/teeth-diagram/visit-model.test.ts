import type { VisitResponse } from '@/lib/convex/data/visits';
import { describe, expect, test } from 'vitest';
import {
  EMPTY_PENDING,
  type PendingChanges
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';
import {
  type TreatmentCatalogItem,
  buildOptimisticVisits
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';

const nowIso = '2026-05-31T10:00:00.000Z';

function buildVisit(overrides: Partial<VisitResponse> = {}): VisitResponse {
  return {
    id: 'visit-1',
    patientId: 'patient-1',
    patientName: 'Patient One',
    dentistId: 'dentist-1',
    branchId: 'branch-1',
    treatmentPlanId: null,
    organizationId: 'org-1',
    title: null,
    notes: null,
    treatmentPriceOverrides: {},
    dentition: 'adult',
    status: 'scheduled',
    scheduledAt: nowIso,
    endTime: '2026-05-31T10:15:00.000Z',
    checkedInAt: null,
    completedAt: null,
    patientArrived: false,
    patientArrivedAt: null,
    lateByMinutes: null,
    cancellationReason: null,
    totalPrice: 0,
    dentistName: 'Dentist One',
    isDentistArchived: false,
    toothTreatments: [],
    stockItems: [],
    invoiceId: null,
    invoiceStatus: null,
    invoicePaidAmount: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    ...overrides
  } as VisitResponse;
}

function buildPendingCreate(
  overrides: Partial<PendingChanges['createVisits'][number]> = {}
): PendingChanges['createVisits'][number] {
  return {
    tempId: 'temp-visit-1',
    queuedAtIso: nowIso,
    data: {
      patientId: 'patient-1',
      dentistId: 'dentist-1',
      branchId: 'branch-1',
      treatmentPlanId: null,
      treatmentPriceOverrides: {},
      scheduledAt: nowIso,
      endTime: '2026-05-31T10:15:00.000Z',
      dentition: 'adult'
    },
    ...overrides
  };
}

function buildPendingChanges(
  overrides: Partial<PendingChanges> = {}
): PendingChanges {
  return {
    ...EMPTY_PENDING,
    ...overrides
  };
}

function buildVisits(
  options: {
    serverVisits?: VisitResponse[];
    pendingChanges?: PendingChanges;
    savingSnapshot?: PendingChanges | null;
    syncCompleted?: boolean;
    createdVisitIdsByTempId?: ReadonlyMap<string, string>;
    treatmentsCatalogMap?: Map<string, TreatmentCatalogItem>;
  } = {}
) {
  return buildOptimisticVisits({
    serverVisits: options.serverVisits ?? [],
    previousVisits: null,
    pendingChanges: options.pendingChanges ?? EMPTY_PENDING,
    savingSnapshot: options.savingSnapshot ?? null,
    syncCompleted: options.syncCompleted ?? false,
    createdVisitIdsByTempId:
      options.createdVisitIdsByTempId ?? new Map<string, string>(),
    treatmentsCatalogMap:
      options.treatmentsCatalogMap ?? new Map<string, TreatmentCatalogItem>(),
    dentistOptions: [
      {
        id: 'dentist-1',
        user: { name: 'Dentist One' }
      }
    ],
    patientDefaultDentition: 'adult'
  });
}

describe('buildOptimisticVisits pending creates', () => {
  test('does not duplicate a temp visit already present in the cache', () => {
    const pendingCreate = buildPendingCreate({
      data: {
        ...buildPendingCreate().data,
        treatmentPlanId: 'plan-1'
      }
    });
    const visits = buildVisits({
      serverVisits: [
        buildVisit({
          id: pendingCreate.tempId,
          treatmentPlanId: 'plan-1'
        })
      ],
      pendingChanges: buildPendingChanges({
        createVisits: [pendingCreate]
      })
    });

    expect(visits).toHaveLength(1);
    expect(visits[0]?.id).toBe(pendingCreate.tempId);
    expect(visits[0]?.treatmentPlanId).toBe('plan-1');
  });

  test('uses the real server visit after a temp id is resolved', () => {
    const pendingCreate = buildPendingCreate();
    const visits = buildVisits({
      serverVisits: [buildVisit({ id: 'visit-1' })],
      pendingChanges: buildPendingChanges({
        createVisits: [pendingCreate]
      }),
      createdVisitIdsByTempId: new Map([[pendingCreate.tempId, 'visit-1']])
    });

    expect(visits.map((visit) => visit.id)).toEqual(['visit-1']);
  });

  test('remaps pending treatment additions from a resolved temp visit', () => {
    const pendingCreate = buildPendingCreate();
    const visits = buildVisits({
      serverVisits: [buildVisit({ id: 'visit-1' })],
      pendingChanges: buildPendingChanges({
        createVisits: [pendingCreate],
        addTreatments: [
          {
            tempId: 'temp-treatment-1',
            queuedAtIso: nowIso,
            visitId: pendingCreate.tempId,
            body: {
              toothNumber: 11,
              toothNumbers: [11],
              scope: 'tooth',
              treatmentId: 'treatment-1',
              priceOverride: null
            },
            treatmentSnapshot: {
              name: 'Filling',
              color: '#336699',
              code: 'F1',
              price: '50',
              scope: 'tooth'
            }
          }
        ]
      }),
      createdVisitIdsByTempId: new Map([[pendingCreate.tempId, 'visit-1']])
    });

    expect(visits).toHaveLength(1);
    expect(visits[0]?.toothTreatments).toHaveLength(1);
    expect(visits[0]?.toothTreatments[0]?.visitId).toBe('visit-1');
  });
});
