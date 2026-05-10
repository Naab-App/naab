import type {
  FilterConnector,
  FilterOperator
} from '@/@types/common/advanced-filters';

export interface CompactRule {
  t: 'r';
  f: string;
  o: FilterOperator;
  v: string | number | boolean | string[];
}

export interface CompactGroup {
  t: 'g';
  c: FilterConnector;
  i: CompactItem[];
}

export type CompactItem = CompactRule | CompactGroup;
