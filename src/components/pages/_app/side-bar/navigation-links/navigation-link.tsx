import { useCallback, useRef } from 'react';
import { type Icon, type IconProps } from '@phosphor-icons/react';
import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { ExpandChevron } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/expand-chevron';
import { NestedLinksList } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';
import { buttonVariants } from '@/components/ui/button';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { useDirection } from '@/hooks/common/use-direction';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useSidebarNavStore } from '@/stores/sidebar-nav';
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
  const initiallyExpanded = useRef(props.isExpanded);
  const hasCollapsedOnce = useRef(false);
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

  if (!props.isExpanded && initiallyExpanded.current) {
    hasCollapsedOnce.current = true;
  }
  const shouldAnimate = initiallyExpanded.current
    ? hasCollapsedOnce.current
    : true;

  const expansionMode = useSidebarNavStore((s) => s.expansionMode);
  const pathnameFromSidebar = useSidebarNavStore(
    (s) => s.pathnameExpansionFromSidebar
  );
  const effectiveShouldAnimate =
    expansionMode === 'pathname' && !pathnameFromSidebar
      ? false
      : shouldAnimate;

  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const isSidebarOpen = props.sidebar.isOpen;
  const hasChildren = nestedLinks && nestedLinks.length > 0;
  const expandTransition = reduceMotion
    ? { duration: 0 }
    : {
        duration: !effectiveShouldAnimate ? 0 : 0.4,
        ease: [0.4, 0, 0.2, 1] as const
      };
  const chevronTransition = reduceMotion
    ? { duration: 0 }
    : {
        duration: !effectiveShouldAnimate ? 0 : 0.3,
        ease: [0.4, 0, 0.2, 1] as const
      };
  const innerTransition = reduceMotion
    ? { duration: 0 }
    : {
        duration: !effectiveShouldAnimate ? 0 : 0.3,
        ease: [0.4, 0, 0.2, 1] as const
      };
  const isActive = href ? isPathActive(currentPathname, href) : false;
  const isChildActive = hasChildren
    ? nestedLinks.some((child) => isPathActive(currentPathname, child.href))
    : false;
  const isRtl = direction === 'rtl';
  const chevronRotation = props.isExpanded ? 90 : isRtl ? 180 : 0;
  const isSelfActive = isActive && !isChildActive;
  const canCollapse = !isChildActive || !props.isExpanded;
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
  }, [prefetchRoute, href]);

  const handleParentLinkMouseDown = useCallback(
    (event: React.MouseEvent) => {
      if (isSelfActive) {
        event.preventDefault();

        return;
      }
      if (!href || !canHandlePointerNavigation(event)) return;

      suppressParentPointerClickRef.current = true;
      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      onNavigate?.();
      void router.navigate({ to: href });
    },
    [
      canHandlePointerNavigation,
      currentPathname,
      href,
      isSelfActive,
      onNavigate,
      router
    ]
  );

  const handleParentLinkClick = useCallback(
    (event: React.MouseEvent) => {
      if (suppressParentPointerClickRef.current) {
        suppressParentPointerClickRef.current = false;
        event.preventDefault();

        return;
      }
      if (event.detail !== 0) return;
      if (!hasChildren) {
        useSidebarNavStore.getState().markPendingSidebarNavigation();
        onNavigate?.();

        return;
      }
      if (isSelfActive) event.preventDefault();
    },
    [hasChildren, href, isSelfActive, onNavigate]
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
      if (!canHandlePointerNavigation(event)) return;

      suppressChildPointerClickRef.current = true;
      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      onNavigate?.();
      void router.navigate({ to: childHref });
    },
    [canHandlePointerNavigation, currentPathname, onNavigate, router]
  );

  const handleChildClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (suppressChildPointerClickRef.current) {
        suppressChildPointerClickRef.current = false;
        event.preventDefault();

        return;
      }
      if (event.detail !== 0) return;
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      onNavigate?.();
    },
    [onNavigate]
  );

  const handleChildPointerEnter = useCallback(
    (childHref: string) => {
      prefetchRoute(childHref);
    },
    [prefetchRoute]
  );

  const tooltipSide = isRtl ? 'left' : 'right';

  const parentElement = href ? (
    <Link
      to={href}
      className={cn(
        buttonVariants({
          variant: isSelfActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'w-full justify-start rounded-lg overflow-hidden'
      )}
      onMouseDown={handleParentLinkMouseDown}
      onClick={handleParentLinkClick}
      onPointerEnter={prefetchCurrentLink}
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
      <ExpandChevron
        isVisible={!!hasChildren && isSidebarOpen}
        rotation={chevronRotation}
        canCollapse={canCollapse}
        isExpanded={props.isExpanded}
        transition={chevronTransition}
        onToggle={onToggleExpand}
      />
    </Link>
  ) : (
    <button
      type="button"
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'md' }),
        'justify-start rounded-lg overflow-hidden w-full'
      )}
      onMouseDown={handleParentButtonMouseDown}
      onPointerEnter={prefetchCurrentLink}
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
      <ExpandChevron
        isVisible={!!hasChildren && isSidebarOpen}
        rotation={chevronRotation}
        canCollapse={canCollapse}
        isExpanded={props.isExpanded}
        transition={chevronTransition}
        onToggle={onToggleExpand}
      />
    </button>
  );

  return (
    <div className="flex flex-col">
      <Tooltip disabled={isSidebarOpen}>
        <TooltipTrigger className="w-full" render={parentElement} />
        <TooltipPopup
          side={tooltipSide}
          sideOffset={8}
          className="max-w-xs whitespace-normal"
        >
          {label}
        </TooltipPopup>
      </Tooltip>
      {hasChildren && (
        <NestedLinksList
          links={nestedLinks}
          currentPathname={currentPathname}
          isSidebarOpen={isSidebarOpen}
          isExpanded={props.isExpanded}
          shouldAnimate={effectiveShouldAnimate}
          reduceMotion={reduceMotion}
          expandTransition={expandTransition}
          innerTransition={innerTransition}
          onChildMouseDown={handleChildMouseDown}
          onChildClick={handleChildClick}
          onChildPointerEnter={handleChildPointerEnter}
        />
      )}
    </div>
  );
}
