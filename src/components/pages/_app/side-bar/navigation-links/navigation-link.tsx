import { type Icon } from '@phosphor-icons/react';
import { useRouter, useRouterState } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

function normalizePath(path: string) {
  if (path === '/') return '/';
  return path.replace(/\/+$/, '');
}

function isPathActive(currentPath: string, targetPath: string) {
  const current = normalizePath(currentPath);
  const target = normalizePath(targetPath);
  if (target === '/') return current === '/';
  if (current === target) return true;
  return current.startsWith(`${target}/`);
}

interface NavigationLinkProps {
  icon: Icon;
  label: string;
  href: string;
  sidebar: SidebarHook;
}

export function NavigationLink(props: NavigationLinkProps) {
  const router = useRouter();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const handleNavigation = () => router.navigate({ to: props.href });
  const isActive = isPathActive(currentPathname, props.href);

  return (
    <Button
      variant={isActive ? 'secondary' : 'ghost'}
      size="md"
      className="justify-start rounded-lg overflow-hidden"
      prefixIcon={props.icon}
      onClick={handleNavigation}
    >
      <p
        className={cn(
          'text-sm font-medium w-full text-start whitespace-nowrap transition-opacity duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.label}
      </p>
    </Button>
  );
}
