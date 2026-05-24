import type { ComponentPropsWithoutRef } from 'react';

export interface DraggableTreatment {
  id: string;
  name: string;
  color: string;
  code?: string | null;
  price?: number;
}

export interface DraggableTreatmentCardProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  treatment: DraggableTreatment;
  overriddenPrice?: number;
  onClickCard?: () => void;
  disabled?: boolean;
  layout?: 'card' | 'figma-row';
}
