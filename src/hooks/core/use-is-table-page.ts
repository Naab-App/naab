import { useRouterState } from '@tanstack/react-router';

const TABLE_PAGE_PATTERNS = [
  /^\/patients$/,
  /^\/patients\/[^/]+$/,
  /^\/branches$/,
  /^\/sales$/,
  /^\/clinic$/,
  /^\/dentists$/,
  /^\/staff$/,
  /^\/stock$/,
  /^\/treasury$/
] as const;

export function useIsTablePage(): boolean {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  return TABLE_PAGE_PATTERNS.some((pattern) => pattern.test(pathname));
}
