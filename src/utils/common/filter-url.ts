import type {
  FilterConnector,
  FilterGroup,
  FilterItem,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';

interface CompactRule {
  t: 'r';
  f: string;
  o: FilterOperator;
  v: string | number | boolean | string[];
}

interface CompactGroup {
  t: 'g';
  c: FilterConnector;
  i: CompactItem[];
}

type CompactItem = CompactRule | CompactGroup;

function compactItem(item: FilterItem): CompactItem {
  if (item.type === 'rule') {
    return { t: 'r', f: item.field, o: item.operator, v: item.value };
  }

  return {
    t: 'g',
    c: item.connector,
    i: item.items.map(compactItem)
  };
}

function expandItem(compact: CompactItem): FilterItem {
  if (compact.t === 'r') {
    return {
      id: crypto.randomUUID(),
      type: 'rule',
      field: compact.f,
      operator: compact.o,
      value: compact.v
    } satisfies FilterRule;
  }

  return {
    id: crypto.randomUUID(),
    type: 'group',
    connector: compact.c,
    items: compact.i.map(expandItem)
  } satisfies FilterGroup;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function utf8ToBase64Url(str: string): string {
  const bytes = encoder.encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }

  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToUtf8(base64url: string): string {
  let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4;
  if (pad === 2) base64 += '==';
  else if (pad === 3) base64 += '=';

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return decoder.decode(bytes);
}

export function encodeFiltersToUrl(root: FilterGroup): string | undefined {
  if (root.items.length === 0) return undefined;

  const compact: CompactGroup = {
    t: 'g',
    c: root.connector,
    i: root.items.map(compactItem)
  };

  try {
    return utf8ToBase64Url(JSON.stringify(compact));
  } catch {
    return undefined;
  }
}

export function decodeFiltersFromUrl(encoded: string): FilterGroup | null {
  try {
    const parsed = JSON.parse(base64UrlToUtf8(encoded)) as CompactGroup;
    if (parsed.t !== 'g' || !Array.isArray(parsed.i)) return null;

    return {
      id: 'root',
      type: 'group',
      connector: parsed.c ?? 'and',
      items: parsed.i.map(expandItem)
    };
  } catch {
    return null;
  }
}
