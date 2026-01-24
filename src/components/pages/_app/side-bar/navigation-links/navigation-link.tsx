import { useCallback } from 'react';

import { type Icon, type IconProps } from '@phosphor-icons/react';
import { Link, useRouter, useRouterState } from '@tanstack/react-router';

import { buttonVariants } from '@/components/ui/button';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

function normalizePath(path: string) {
  if (path === '/') return '/';
  return path.replace(/\/+$/, '');
}

const RELATED_ROUTES: Record<string, string[]> = {
  '/patients': ['/treatment-plan']
};

function isPathActive(currentPath: string, targetPath: string) {
  const current = normalizePath(currentPath);
  const target = normalizePath(targetPath);
  if (target === '/') return current === '/';
  if (current === target) return true;
  if (current.startsWith(`${target}/`)) return true;
  const relatedPaths = RELATED_ROUTES[target];
  if (relatedPaths) {
    return relatedPaths.some(
      (related) => current === related || current.startsWith(`${related}/`)
    );
  }
  return false;
}

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'duotone',
  className: 'size-5 flex-shrink-0'
};

interface NavigationLinkProps {
  icon: Icon;
  label: string;
  href: string;
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export function NavigationLink(props: NavigationLinkProps) {
  const router = useRouter();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const isActive = isPathActive(currentPathname, props.href);
  const IconComponent = props.icon;

  const handlePrefetch = useCallback(() => {
    router.preloadRoute({ to: props.href });
  }, [router, props.href]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      router.navigate({ to: props.href });
      props.onNavigate?.();
    },
    [router, props.href, props.onNavigate]
  );

  return (
    <Link
      to={props.href}
      className={cn(
        buttonVariants({
          variant: isActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'justify-start rounded-lg overflow-hidden'
      )}
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
      onClick={handleClick}
    >
      <IconComponent {...DEFAULT_ICON_PROPS} />
      <p
        className={cn(
          'text-sm font-medium w-full text-start whitespace-nowrap transition-opacity duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.label}
      </p>
    </Link>
  );
}
