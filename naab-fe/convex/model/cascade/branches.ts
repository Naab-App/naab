import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { now } from '../clinical/common';


export async function cascadeArchiveBranch(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  branchId: Id<'branches'>
): Promise<void> {
  const timestamp = now();
  const visits = await ctx.db
    .query('visits')
    .withIndex('by_branch', (q) => q.eq('branchId', branchId))
    .collect();

  const futureScheduledVisits = visits.filter((visit) => {
    if (visit.clinicId !== clinicId) {
      return false;
    }

    if (visit.deletedAt !== undefined) {
      return false;
    }

    if (visit.status !== 'scheduled') {
      return false;
    }

    if (visit.scheduledAt === undefined) {
      return true;
    }

    return visit.scheduledAt > timestamp;
  });

  await Promise.all(
    futureScheduledVisits.map((visit) =>
      ctx.db.patch(visit._id, {
        status: 'cancelled',
        cancelledAt: timestamp,
        updatedAt: timestamp
      })
    )
  );

  await ctx.db.patch(branchId, {
    deletedAt: timestamp,
    updatedAt: timestamp
  });
}
