import type { TFunction } from 'i18next';
import { toast } from 'sonner';

export interface VisitDeleteTarget {
  visitId: string;
  patientId: string;
}

export interface BulkVisitDeleteResult {
  succeededCount: number;
  failedCount: number;
}

export async function executeBulkVisitDeletes(
  targets: VisitDeleteTarget[],
  deleteVisit: (target: VisitDeleteTarget) => Promise<unknown>
): Promise<BulkVisitDeleteResult> {
  if (targets.length === 0) {
    return { succeededCount: 0, failedCount: 0 };
  }

  const results = await Promise.allSettled(
    targets.map((target) => deleteVisit(target))
  );

  let succeededCount = 0;
  let failedCount = 0;

  for (const result of results) {
    if (result.status === 'fulfilled') {
      succeededCount += 1;
    } else {
      failedCount += 1;
    }
  }

  return { succeededCount, failedCount };
}

export function showBulkVisitDeleteToasts(
  t: TFunction,
  result: BulkVisitDeleteResult
): void {
  const { succeededCount, failedCount } = result;

  if (failedCount === 0) {
    toast.success(
      t('bigCalendar.deleteVisitToast.success', { count: succeededCount })
    );

    return;
  }

  if (succeededCount === 0) {
    toast.error(
      t('bigCalendar.deleteVisitToast.failed', { count: failedCount })
    );

    return;
  }

  toast.warning(
    t('bigCalendar.deleteVisitToast.partial', {
      deleted: t('bigCalendar.deleteVisitToast.partialDeleted', {
        count: succeededCount
      }),
      failed: t('bigCalendar.deleteVisitToast.partialFailed', {
        count: failedCount
      })
    })
  );
}
