import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { now } from '../clinical/common';
import { requireFamily } from '../clinical/records';

export async function cascadeDeleteFamily(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  familyId: Id<'families'>
) {
  const family = await requireFamily(ctx, clinicId, familyId);
  const members = await ctx.db
    .query('patients')
    .withIndex('by_family', (q) => q.eq('familyId', family._id))
    .collect();
  const timestamp = now();

  await Promise.all(
    members
      .filter((patient) => patient.deletedAt === undefined)
      .map((patient) =>
        ctx.db.patch(patient._id, {
          familyId: undefined,
          updatedAt: timestamp
        })
      )
  );

  await ctx.db.patch(family._id, {
    headPatientId: undefined,
    deletedAt: timestamp,
    updatedAt: timestamp
  });
}
