import { useCallback, useRef } from 'react';
import {
  CaretRightIcon,
  type Icon,
  type IconProps
} from '@phosphor-icons/react';
import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
import { buttonVariants } from '@/components/ui/button';
import { useDirection } from '@/hooks/common/use-direction';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

function normalizePath(path: string) {
  if (path === '/') return '/';

  return path.replace(/\/+$/, '');
}

const RELATED_ROUTES: Record<string, string[]> = {
  '/patients': ['/visits']
};

export function isPathActive(currentPath: string, targetPath: string) {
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
  className: 'size-5 shrink-0'
};

interface NavigationLinkChild {
  icon: Icon;
  label: string;
  href: string;
}

interface NavigationLinkData {
  icon: Icon;
  label: string;
  href?: string;
  nestedLinks?: NavigationLinkChild[];
}

interface NavigationLinkProps {
  navigationLink: NavigationLinkData;
  sidebar: SidebarHook;
  onNavigate?: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export function NavigationLink(props: NavigationLinkProps) {
  const router = useRouter();
  const direction = useDirection();
  const hasMounted = useRef(false);
  const suppressParentPointerClickRef = useRef(false);
  const suppressChildPointerClickRef = useRef(false);
  const {
    href,
    label,
    icon: NavigationIcon,
    nestedLinks
  } = props.navigationLink;
  const { onNavigate, onToggleExpand } = props;
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const shouldAnimate = hasMounted.current;
  if (!hasMounted.current) {
    hasMounted.current = true;
  }

  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const isSidebarOpen = props.sidebar.isOpen;
  const hasChildren = nestedLinks && nestedLinks.length > 0;
  const expandTransition = reduceMotion
    ? { duration: 0 }
    : { duration: !shouldAnimate ? 0 : 0.4, ease: [0.4, 0, 0.2, 1] as const };
  const chevronTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const };
  const innerTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const };
  const isActive = href ? isPathActive(currentPathname, href) : false;
  const isChildActive = hasChildren
    ? nestedLinks.some((child) => isPathActive(currentPathname, child.href))
    : false;
  const isRtl = direction === 'rtl';
  const chevronRotation = props.isExpanded ? 90 : isRtl ? 180 : 0;
  const isSelfActive = isActive && !isChildActive;
  const isGroupActive = isActive || isChildActive;
  const canCollapse = !isGroupActive || !props.isExpanded;
  const canHandlePointerNavigation = useCallback((event: React.MouseEvent) => {
    return (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    );
  }, []);

  const prefetchRoute = useCallback(
    (to: string) => {
      void router.preloadRoute({ to }).catch((error) => {
        if (import.meta.env.DEV) {
          console.warn(`Route preload failed for "${to}"`, error);
        }
      });
    },
    [router]
  );

  const prefetchCurrentLink = useCallback(() => {
    if (href) {
      prefetchRoute(href);
    }
    nestedLinks?.forEach((child) => prefetchRoute(child.href));
  }, [prefetchRoute, href, nestedLinks]);

  const handleParentLinkMouseDown = useCallback(
    (event: React.MouseEvent) => {
      if (isActive) {
        event.preventDefault();

        return;
      }
      if (!href || !canHandlePointerNavigation(event)) {
        return;
      }

      suppressParentPointerClickRef.current = true;
      event.preventDefault();
      onNavigate?.();
      void router.navigate({ to: href });
    },
    [canHandlePointerNavigation, href, isActive, onNavigate, router]
  );

  const handleParentLinkClick = useCallback(
    (event: React.MouseEvent) => {
      if (suppressParentPointerClickRef.current) {
        suppressParentPointerClickRef.current = false;
        event.preventDefault();

        return;
      }
      if (event.detail !== 0) {
        return;
      }
      if (!hasChildren) {
        onNavigate?.();

        return;
      }
      if (isActive) {
        event.preventDefault();
      }
    },
    [hasChildren, isActive, onNavigate]
  );

  const handleParentButtonMouseDown = useCallback(() => {
    if (hasChildren) {
      onToggleExpand();

      return;
    }

    onNavigate?.();
  }, [hasChildren, onNavigate, onToggleExpand]);

  const handleChildMouseDown = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>, childHref: string) => {
      if (!canHandlePointerNavigation(event)) {
        return;
      }
      suppressChildPointerClickRef.current = true;
      event.preventDefault();
      onNavigate?.();
      void router.navigate({ to: childHref });
    },
    [canHandlePointerNavigation, onNavigate, router]
  );

  const handleChildClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (suppressChildPointerClickRef.current) {
        suppressChildPointerClickRef.current = false;
        event.preventDefault();

        return;
      }
      if (event.detail !== 0) {
        return;
      }
      onNavigate?.();
    },
    [onNavigate]
  );

  const handlePointerEnter = useCallback(() => {
    prefetchCurrentLink();
  }, [prefetchCurrentLink]);

  const handleFocusCapture = useCallback(() => {
    prefetchCurrentLink();
  }, [prefetchCurrentLink]);

  const handleChildPointerEnter = useCallback(
    (childHref: string) => {
      prefetchRoute(childHref);
    },
    [prefetchRoute]
  );

  const handleChildFocusCapture = useCallback(
    (childHref: string) => {
      prefetchRoute(childHref);
    },
    [prefetchRoute]
  );

  const parentElement = href ? (
    <Link
      to={href}
      preload="intent"
      className={cn(
        buttonVariants({
          variant: isSelfActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'justify-start rounded-lg overflow-hidden'
      )}
      onMouseDown={handleParentLinkMouseDown}
      onClick={handleParentLinkClick}
      onPointerEnter={handlePointerEnter}
      onFocusCapture={handleFocusCapture}
    >
      <NavigationIcon {...DEFAULT_ICON_PROPS} />
      <p
        className={cn(
          'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
          isSidebarOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {label}
      </p>
      <AnimatePresence initial={false}>
        {hasChildren && isSidebarOpen && (
          <motion.button
            type="button"
            initial={false}
            animate={{ rotate: chevronRotation, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={chevronTransition}
            className={cn(
              'shrink-0 p-0.5 -m-0.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              canCollapse ? 'hover:bg-muted/50' : 'cursor-default opacity-60'
            )}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!canCollapse) return;
              onToggleExpand();
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            aria-label={props.isExpanded ? 'Collapse' : 'Expand'}
            aria-expanded={props.isExpanded}
          >
            <CaretRightIcon className="size-4" weight="bold" />
          </motion.button>
        )}
      </AnimatePresence>
    </Link>
  ) : (
    <button
      type="button"
      className={cn(
        buttonVariants({
          variant: 'ghost',
          size: 'md'
        }),
        'justify-start rounded-lg overflow-hidden w-full'
      )}
      onMouseDown={handleParentButtonMouseDown}
      onPointerEnter={handlePointerEnter}
      onFocusCapture={handleFocusCapture}
    >
      <NavigationIcon {...DEFAULT_ICON_PROPS} />
      <p
        className={cn(
          'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
          isSidebarOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {label}
      </p>
      <AnimatePresence initial={false}>
        {hasChildren && isSidebarOpen && (
          <motion.button
            type="button"
            initial={false}
            animate={{ rotate: chevronRotation, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={chevronTransition}
            className={cn(
              'shrink-0 p-0.5 -m-0.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              canCollapse ? 'hover:bg-muted/50' : 'cursor-default opacity-60'
            )}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!canCollapse) return;
              onToggleExpand();
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            aria-label={props.isExpanded ? 'Collapse' : 'Expand'}
            aria-expanded={props.isExpanded}
          >
            <CaretRightIcon className="size-4" weight="bold" />
          </motion.button>
        )}
      </AnimatePresence>
    </button>
  );

  return (
    <div className="flex flex-col">
      {parentElement}
      <AnimatePresence initial={false}>
        {hasChildren && props.isExpanded && (
          <motion.div
            initial={
              !shouldAnimate ? false : { height: 0, opacity: 0, marginTop: 0 }
            }
            animate={{
              height: 'auto',
              opacity: 1,
              marginTop: 4
            }}
            exit={{ height: 0, opacity: 0, marginTop: 0 }}
            transition={expandTransition}
            className="overflow-hidden"
          >
            <motion.div
              initial={false}
              animate={{
                marginInlineStart: isSidebarOpen ? 14 : 0,
                paddingInlineStart: isSidebarOpen ? 8 : 0,
                borderInlineStartWidth: isSidebarOpen ? 1 : 0
              }}
              transition={innerTransition}
              className="flex flex-col gap-1 border-s border-border"
            >
              <AnimatePresence>
                {nestedLinks.map((child, index) => {
                  const ChildIcon = child.icon;
                  const isChildLinkActive = isPathActive(
                    currentPathname,
                    child.href
                  );

                  return (
                    <motion.div
                      key={child.href}
                      initial={
                        !shouldAnimate || reduceMotion
                          ? false
                          : { opacity: 0, filter: 'blur(2px)' }
                      }
                      animate={{ opacity: 1, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, filter: 'blur(2px)' }}
                      transition={
                        reduceMotion
                          ? { duration: 0, delay: 0 }
                          : {
                              duration: !shouldAnimate ? 0 : 0.2,
                              delay: !shouldAnimate ? 0 : index * 0.03,
                              ease: [0.25, 0.46, 0.45, 0.94] as const
                            }
                      }
                    >
                      <Link
                        to={child.href}
                        preload="intent"
                        aria-label={isSidebarOpen ? undefined : child.label}
                        className={cn(
                          buttonVariants({
                            variant: isChildLinkActive ? 'secondary' : 'ghost',
                            size: 'md'
                          }),
                          'justify-start rounded-lg overflow-hidden h-[34px] px-2.5'
                        )}
                        onMouseDown={(event) =>
                          handleChildMouseDown(event, child.href)
                        }
                        onClick={handleChildClick}
                        onPointerEnter={() =>
                          handleChildPointerEnter(child.href)
                        }
                        onFocusCapture={() =>
                          handleChildFocusCapture(child.href)
                        }
                      >
                        <ChildIcon
                          weight="duotone"
                          className="size-4 shrink-0"
                        />
                        <p
                          aria-hidden={!isSidebarOpen}
                          className={cn(
                            'text-sm font-medium text-start whitespace-nowrap overflow-hidden transition-[opacity,width,margin] duration-300',
                            isSidebarOpen
                              ? 'opacity-100 w-full ms-2'
                              : 'opacity-0 w-0 ms-0'
                          )}
                        >
                          {child.label}
                        </p>
                      </Link>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
