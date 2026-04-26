import { api as convexApi } from '@/lib/convex/api';
import type { ConvexFamilyDto } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import { asConvexId } from '@/lib/convex/convex-ids';

export async function queryFamily(familyId: string): Promise<ConvexFamilyDto> {
  return requireConvexClient().query(convexApi.families.get, {
    familyId: asConvexId('families', familyId)
  });
}
