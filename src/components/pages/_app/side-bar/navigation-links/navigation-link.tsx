import type { PropsWithChildren } from 'react';

import { type Icon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

interface NavigationLinkProps extends PropsWithChildren {
  icon: Icon;
  label: string;
  href: string;
  isActive: boolean;
  sidebar: SidebarHook;
}

export function NavigationLink(props: NavigationLinkProps) {
  const router = useRouter();

  const handleNavigation = () => router.navigate({ to: props.href });

  return (
    <Button
      variant={props.isActive ? 'secondary' : 'ghost'}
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
