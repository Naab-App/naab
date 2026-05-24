import type { TFunction } from 'i18next';
import { toast } from 'sonner';

interface VisitDeleteTarget {
  visitId: string;
  patientId: string;
}

interface BulkVisitDeleteResult {
  succeededCount: number;
  failedCount: number;
}

export async function executeBulkVisitDeletes(
  targets: VisitDeleteTarget[],
  deleteVisit: (target: VisitDeleteTarget) => Promise<unknown>
): Promise<BulkVisitDeleteResult> {
  const results = await Promise.allSettled(targets.map(deleteVisit));
  const succeededCount = results.filter((r) => r.status === 'fulfilled').length;

  return { succeededCount, failedCount: results.length - succeededCount };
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
