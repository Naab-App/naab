import { useCallback, useRef } from 'react';

import {
  CaretRightIcon,
  type Icon,
  type IconProps
} from '@phosphor-icons/react';
import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';

import { buttonVariants } from '@/components/ui/button';
import { useDirection } from '@/hooks/common';
import type { SidebarHook } from '@/hooks/pages/_app';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common';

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

interface NavigationLinkProps {
  icon: Icon;
  label: string;
  href?: string;
  sidebar: SidebarHook;
  onNavigate?: () => void;
  nestedLinks?: NavigationLinkChild[];
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export function NavigationLink(props: NavigationLinkProps) {
  const router = useRouter();
  const direction = useDirection();
  const hasMounted = useRef(false);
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
  const nestedLinks = props.nestedLinks;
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
  const isActive = props.href
    ? isPathActive(currentPathname, props.href)
    : false;
  const isChildActive = hasChildren
    ? nestedLinks.some((child) => isPathActive(currentPathname, child.href))
    : false;
  const isRtl = direction === 'rtl';
  const chevronRotation = props.isExpanded ? 90 : isRtl ? 180 : 0;
  const isSelfActive = isActive && !isChildActive;

  const requestAction = useUnsavedChangesStore((s) => s.requestAction);

  const performNavigation = useCallback(() => {
    const action = () => {
      if (hasChildren) {
        props.onToggleExpand();
        if (props.href && !isActive) {
          router.navigate({ to: props.href });
        }
        return;
      }
      if (props.href) {
        router.navigate({ to: props.href });
        props.onNavigate?.();
      }
    };
    requestAction(action);
  }, [
    router,
    props.href,
    isActive,
    props.onNavigate,
    hasChildren,
    props.onToggleExpand,
    requestAction
  ]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      performNavigation();
    },
    [performNavigation]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (e.detail > 0) return;
      performNavigation();
    },
    [performNavigation]
  );

  const performChildNavigation = useCallback(
    (childHref: string) => {
      requestAction(() => {
        router.navigate({ to: childHref });
        props.onNavigate?.();
      });
    },
    [router, props.onNavigate, requestAction]
  );

  const handleChildMouseDown = useCallback(
    (e: React.MouseEvent, childHref: string) => {
      if (e.button !== 0) return;
      e.preventDefault();
      performChildNavigation(childHref);
    },
    [performChildNavigation]
  );

  const handleChildClick = useCallback(
    (e: React.MouseEvent, childHref: string) => {
      e.preventDefault();
      if (e.detail > 0) return;
      performChildNavigation(childHref);
    },
    [performChildNavigation]
  );

  const parentElement = props.href ? (
    <Link
      to={props.href}
      className={cn(
        buttonVariants({
          variant: isSelfActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'justify-start rounded-lg overflow-hidden'
      )}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      <props.icon {...DEFAULT_ICON_PROPS} />
      <p
        className={cn(
          'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
          isSidebarOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.label}
      </p>
      {hasChildren && isSidebarOpen && (
        <motion.div
          initial={false}
          animate={{ rotate: chevronRotation }}
          transition={chevronTransition}
          className="shrink-0"
        >
          <CaretRightIcon className="size-4" weight="bold" />
        </motion.div>
      )}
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
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      <props.icon {...DEFAULT_ICON_PROPS} />
      <p
        className={cn(
          'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
          isSidebarOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.label}
      </p>
      {hasChildren && isSidebarOpen && (
        <motion.div
          initial={false}
          animate={{ rotate: chevronRotation }}
          transition={chevronTransition}
          className="shrink-0"
        >
          <CaretRightIcon className="size-4" weight="bold" />
        </motion.div>
      )}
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
                        aria-label={isSidebarOpen ? undefined : child.label}
                        className={cn(
                          buttonVariants({
                            variant: isChildLinkActive ? 'secondary' : 'ghost',
                            size: 'md'
                          }),
                          'justify-start rounded-lg overflow-hidden h-[34px] px-2.5'
                        )}
                        onMouseDown={(e) => handleChildMouseDown(e, child.href)}
                        onClick={(e) => handleChildClick(e, child.href)}
                      >
                        <ChildIcon
                          weight="duotone"
                          className="size-4 shrink-0"
                        />
                        <p
                          aria-hidden={!isSidebarOpen}
                          className={cn(
                            'text-sm font-medium text-start whitespace-nowrap overflow-hidden transition-all duration-300',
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
