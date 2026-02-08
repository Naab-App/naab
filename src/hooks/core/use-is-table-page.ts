import { useRouterState } from '@tanstack/react-router';

const TABLE_PAGE_PATTERNS = [
  /^\/patients$/,
  /^\/patients\/[^/]+$/,
  /^\/branches$/,
  /^\/sales$/,
  /^\/reports$/,
  /^\/clinic$/,
  /^\/dentists$/,
  /^\/staff$/,
  /^\/treatments$/,
  /^\/stock$/,
  /^\/treasury$/
] as const;

export function useIsTablePage(): boolean {
  const { pathname, search } = useRouterState({
    select: (state) => ({
      pathname: state.location.pathname,
      search: state.location.search as { tab?: string }
    })
  });

  if (pathname === '/settings' && search.tab === 'billing') {
    return true;
  }

  return TABLE_PAGE_PATTERNS.some((pattern) => pattern.test(pathname));
}
