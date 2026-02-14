import { api } from '@/api';
import { PERMISSIONS } from '@/constants/core/permissions';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';

export interface StaffDetailLoaderParams {
  memberId: string;
}

export async function loader(ctx: {
  params: StaffDetailLoaderParams;
}): Promise<void> {
  await prefetchCachedAppQueries([
    [PERMISSIONS.DENTISTS_READ, api.dentists.queryOptions.list()],
    [null, api.permissions.queryOptions.grouped()],
    [null, api.permissions.queryOptions.member(ctx.params.memberId)],
    [null, api.clinics.queryOptions.staffList()]
  ]);
}
