import { type ComponentType, lazy } from 'react';

export function lazyNamed<T extends Record<string, ComponentType>>(
  importFn: () => Promise<T>,
  exportName: keyof T & string
) {
  return lazy(async () => {
    const module = await importFn();

    return { default: module[exportName] };
  });
}
