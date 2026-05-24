import type { FilterGroup, FilterItem } from '@/@types/common/advanced-filters';
import type {
  CompactGroup,
  CompactItem
} from '@/@types/common/utils/filter-url';
import { createClientId } from '@/utils/common/client-id';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function compactItem(item: FilterItem): CompactItem {
  return item.type === 'rule'
    ? { t: 'r', f: item.field, o: item.operator, v: item.value }
    : { t: 'g', c: item.connector, i: item.items.map(compactItem) };
}

function expandItem(compact: CompactItem): FilterItem {
  return compact.t === 'r'
    ? {
        id: createClientId(),
        type: 'rule',
        field: compact.f,
        operator: compact.o,
        value: compact.v
      }
    : {
        id: createClientId(),
        type: 'group',
        connector: compact.c,
        items: compact.i.map(expandItem)
      };
}

function utf8ToBase64Url(str: string): string {
  const bytes = textEncoder.encode(str);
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
  const padLength = (4 - (base64.length % 4)) % 4;
  if (padLength > 0) base64 += '='.repeat(padLength);
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return textDecoder.decode(bytes);
}

function isCompactGroup(value: unknown): value is CompactGroup {
  return (
    typeof value === 'object' && value !== null && (value as CompactGroup).t === 'g' && Array.isArray((value as CompactGroup).i)
  );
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
    const parsed: unknown = JSON.parse(base64UrlToUtf8(encoded));
    if (!isCompactGroup(parsed)) return null;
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
