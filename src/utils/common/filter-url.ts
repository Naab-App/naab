import type {
  FilterGroup,
  FilterItem,
  FilterRule
} from '@/@types/common/advanced-filters';
import type {
  CompactGroup,
  CompactItem
} from '@/@types/common/utils/filter-url';
import { createClientId } from '@/utils/common/client-id';

function compactItem(item: FilterItem): CompactItem {
  return item.type === 'rule'
    ? { t: 'r', f: item.field, o: item.operator, v: item.value }
    : { t: 'g', c: item.connector, i: item.items.map(compactItem) };
}

function expandItem(compact: CompactItem): FilterItem {
  return compact.t === 'r'
    ? ({
        id: createClientId(),
        type: 'rule',
        field: compact.f,
        operator: compact.o,
        value: compact.v
      } satisfies FilterRule)
    : ({
        id: createClientId(),
        type: 'group',
        connector: compact.c,
        items: compact.i.map(expandItem)
      } satisfies FilterGroup);
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function utf8ToBase64Url(str: string): string {
  const bytes = encoder.encode(str);
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join(
    ''
  );

  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToUtf8(base64url: string): string {
  let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  base64 += ['', '', '==', '='][base64.length % 4];

  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));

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
