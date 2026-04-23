import { api as convexApi } from '@/lib/convex/api';
import type { ConvexFamilyDto } from '@/lib/convex/api';
import { asConvexId } from '@/lib/convex/convex-ids';
import { convexClient } from '@/lib/convex/client';

function requireConvexClientForFamily() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export async function queryFamily(familyId: string): Promise<ConvexFamilyDto> {
  return requireConvexClientForFamily().query(convexApi.families.get, {
    familyId: asConvexId('families', familyId)
  });
}
