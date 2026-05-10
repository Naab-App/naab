export interface BackendFilterRule {
  kind: 'rule';
  field: string;
  operator: string;
  value?: unknown;
}

export interface BackendFilterGroup {
  kind: 'group';
  op: 'and' | 'or';
  children: (BackendFilterRule | BackendFilterGroup)[];
}

export type BackendFilterNode = BackendFilterRule | BackendFilterGroup;
