import type { TreatmentScope } from '@naab/shared/clinical';

export interface DraggableTreatment {
  id: string;
  name: string;
  color: string;
  code?: string | null;
  price?: number;
  scope?: TreatmentScope;
}
