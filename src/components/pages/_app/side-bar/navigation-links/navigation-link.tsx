import { useCallback, useState } from 'react';

import { CaretDownIcon, type Icon, type IconProps } from '@phosphor-icons/react';
import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'framer-motion';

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

const CHILD_ICON_PROPS: IconProps = {
  weight: 'duotone',
  className: 'size-4 flex-shrink-0'
};

interface NavigationLinkChild {
  icon: Icon;
  label: string;
  href: string;
}

interface NavigationLinkProps {
  icon: Icon;
  label: string;
  href?: string;
  sidebar: SidebarHook;
  onNavigate?: () => void;
  nestedLinks?: NavigationLinkChild[];
}

export function NavigationLink(props: NavigationLinkProps) {
  const router = useRouter();
  const [isExpanded, setIsExpanded] = useState(false);
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const { href, nestedLinks, onNavigate, icon: IconComponent } = props;
  const hasChildren = nestedLinks && nestedLinks.length > 0;
  const isActive = href ? isPathActive(currentPathname, href) : false;
  const isChildActive = hasChildren
    ? nestedLinks.some((child) => isPathActive(currentPathname, child.href))
    : false;

  const handlePrefetch = useCallback(() => {
    if (href) {
      router.preloadRoute({ to: href });
    }
    if (nestedLinks) {
      nestedLinks.forEach((child) => {
        router.preloadRoute({ to: child.href });
      });
    }
  }, [router, href, nestedLinks]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (hasChildren) {
        setIsExpanded((prev) => !prev);
        if (href) {
          router.navigate({ to: href });
          onNavigate?.();
        }
      } else if (href) {
        router.navigate({ to: href });
        onNavigate?.();
      }
    },
    [router, href, onNavigate, hasChildren]
  );

  const handleChildClick = useCallback(
    (e: React.MouseEvent, childHref: string) => {
      e.preventDefault();
      router.navigate({ to: childHref });
      onNavigate?.();
    },
    [router, onNavigate]
  );

  const handleChildPrefetch = useCallback(
    (href: string) => {
      router.preloadRoute({ to: href });
    },
    [router]
  );

  const parentElement = href ? (
    <Link
      to={href}
      className={cn(
        buttonVariants({
          variant: isActive || isChildActive ? 'secondary' : 'ghost',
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
          'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.label}
      </p>
      {hasChildren && props.sidebar.isOpen && (
        <motion.div
          initial={false}
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="flex-shrink-0"
        >
          <CaretDownIcon className="size-4" weight="bold" />
        </motion.div>
      )}
    </Link>
  ) : (
    <button
      type="button"
      className={cn(
        buttonVariants({
          variant: isChildActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'justify-start rounded-lg overflow-hidden w-full'
      )}
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
      onClick={handleClick}
    >
      <IconComponent {...DEFAULT_ICON_PROPS} />
      <p
        className={cn(
          'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.label}
      </p>
      {hasChildren && props.sidebar.isOpen && (
        <motion.div
          initial={false}
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="flex-shrink-0"
        >
          <CaretDownIcon className="size-4" weight="bold" />
        </motion.div>
      )}
    </button>
  );

  return (
    <div className="flex flex-col">
      {parentElement}
      <AnimatePresence initial={false}>
        {hasChildren && isExpanded && props.sidebar.isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-1 pt-1 ps-8">
              {nestedLinks.map((child) => {
                const ChildIconComponent = child.icon;
                const isChildLinkActive = isPathActive(
                  currentPathname,
                  child.href
                );
                return (
                  <Link
                    key={child.href}
                    to={child.href}
                    className={cn(
                      buttonVariants({
                        variant: isChildLinkActive ? 'secondary' : 'ghost',
                        size: 'sm'
                      }),
                      'justify-start rounded-lg overflow-hidden'
                    )}
                    onMouseEnter={() => handleChildPrefetch(child.href)}
                    onFocus={() => handleChildPrefetch(child.href)}
                    onClick={(e) => handleChildClick(e, child.href)}
                  >
                    <ChildIconComponent {...CHILD_ICON_PROPS} />
                    <p className="text-sm font-medium text-start whitespace-nowrap">
                      {child.label}
                    </p>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
