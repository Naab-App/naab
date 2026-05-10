import type * as React from 'react';

export interface VisitContextAction {
  key: string;
  icon: React.ReactNode;
  label: string;
  onSelect: () => void;
  destructive?: boolean;
  separatorBefore?: boolean;
}
