import type { PrescriptionResponse } from '@/lib/convex/api';
import type { QueryClient } from '@/lib/convex/live-state';

export interface DownloadPrescriptionOptions {
  prescription: PrescriptionResponse;
  patientName: string;
  patientPhone?: string | null;
  patientAge?: number | null;
  patientGender?: string | null;
  queryClient?: QueryClient;
}
