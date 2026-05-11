import { useCallback, useRef } from 'react';
import type { NavigationLinkData } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link';
import { queryClient } from '@/lib/convex/client';
import {
  defaultWarmSearchForPath,
  warmRouteDataForPath
} from '@/lib/routing/app-route-data-warmers';
import { requestReservationsPageWarmMount } from '@/lib/routing/reservations-page-module';
import type { IconProps } from '@phosphor-icons/react';
import {
  Link,
  useNavigate,
  useRouter,
  useRouterState
} from '@tanstack/react-router';
import type { AnyRouter } from '@tanstack/react-router';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip';
import { ExpandChevron } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/expand-chevron';
import { NestedLinksList } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';
import { buttonVariants } from '@/components/ui/button';
import { useDirection } from '@/hooks/common/direction';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useSidebarNavStore } from '@/stores/sidebar-nav';
import { cn } from '@/utils/common/cn';
import { isRoutePathActive } from '@/utils/core/pathname';

export const isPathActive = isRoutePathActive;

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'duotone',
  className: 'size-5 shrink-0'
};
const navigationIntentWarmups = new Map<string, Promise<void>>();

interface NavigationLinkProps {
  navigationLink: NavigationLinkData;
  sidebar: SidebarHook;
  onNavigate?: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

type NavigationLinkExpansionMode = 'toggle' | 'pathname';

interface NavigationLinkAnimationOptions {
  expansionMode: NavigationLinkExpansionMode;
  pathnameFromSidebar: boolean;
  shouldAnimateExpansion: boolean;
  hasSidebarOpenChanged: boolean;
}

export function resolveNavigationLinkShouldAnimate(
  options: NavigationLinkAnimationOptions
) {
  if (options.hasSidebarOpenChanged) {
    return true;
  }

  if (options.expansionMode === 'pathname' && !options.pathnameFromSidebar) {
    return false;
  }

  return options.shouldAnimateExpansion;
}

function normalizeNavigationIntentPath(href: string): string {
  return href !== '/' && href.endsWith('/') ? href.slice(0, -1) : href;
}

function warmNavigationIntentPath(
  router: AnyRouter,
  href: string | undefined
): void {
  if (!href) {
    return;
  }

  const path = normalizeNavigationIntentPath(href);
  if (navigationIntentWarmups.has(path)) {
    return;
  }

  if (path === '/reservations') {
    void requestReservationsPageWarmMount();
  }

  const search = defaultWarmSearchForPath(path);
  const preloadRoute = router.preloadRoute as unknown as (options: {
    to: string;
    search: Record<string, unknown>;
  }) => Promise<unknown> | unknown;
  const warmup = Promise.all([
    Promise.resolve(preloadRoute({ to: path, search })).catch(() => undefined),
    warmRouteDataForPath(queryClient, path, search)
  ])
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      navigationIntentWarmups.delete(path);
    });

  navigationIntentWarmups.set(path, warmup);
}

export function NavigationLink(props: NavigationLinkProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const initiallyExpanded = useRef(props.isExpanded);
  const previousSidebarOpen = useRef(props.sidebar.isOpen);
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
  const isSidebarOpen = props.sidebar.isOpen;
  const hasSidebarOpenChanged = previousSidebarOpen.current !== isSidebarOpen;
  previousSidebarOpen.current = isSidebarOpen;
  const effectiveShouldAnimate = resolveNavigationLinkShouldAnimate({
    expansionMode,
    pathnameFromSidebar,
    shouldAnimateExpansion: shouldAnimate,
    hasSidebarOpenChanged
  });

  const hasChildren = nestedLinks && nestedLinks.length > 0;
  const chevronEase = [0.4, 0, 0.2, 1] as const;
  const chevronRotationTransition = {
    duration: !effectiveShouldAnimate ? 0 : 0.3,
    ease: chevronEase
  };
  const chevronPresenceTransition = {
    duration: !effectiveShouldAnimate ? 0 : 0.3,
    ease: chevronEase
  };
  const isActive = href ? isPathActive(currentPathname, href) : false;
  const isChildActive = hasChildren
    ? nestedLinks.some((child) => isPathActive(currentPathname, child.href))
    : false;
  const direction = useDirection();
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

  const handleParentLinkMouseDown = useCallback(
    (event: React.MouseEvent) => {
      if (isSelfActive) {
        event.preventDefault();

        return;
      }
      if (!href || !canHandlePointerNavigation(event)) return;

      warmNavigationIntentPath(router, href);
      suppressParentPointerClickRef.current = true;
      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      onNavigate?.();
      void navigate({ to: href });
    },
    [
      canHandlePointerNavigation,
      href,
      isSelfActive,
      navigate,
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

      warmNavigationIntentPath(router, childHref);
      suppressChildPointerClickRef.current = true;
      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      onNavigate?.();
      void navigate({ to: childHref });
    },
    [canHandlePointerNavigation, navigate, onNavigate, router]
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
  const handleWarmNavigationIntent = useCallback(
    (intentHref: string | undefined) => {
      warmNavigationIntentPath(router, intentHref);
    },
    [router]
  );

  const parentElement = href ? (
    <Link
      to={href}
      className={cn(
        buttonVariants({
          variant: isSelfActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'w-full justify-start rounded-lg overflow-hidden px-[11px]'
      )}
      onMouseDown={handleParentLinkMouseDown}
      onClick={handleParentLinkClick}
      onMouseEnter={() => handleWarmNavigationIntent(href)}
      onFocus={() => handleWarmNavigationIntent(href)}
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
        rotationTransition={chevronRotationTransition}
        presenceTransition={chevronPresenceTransition}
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
        rotationTransition={chevronRotationTransition}
        presenceTransition={chevronPresenceTransition}
        onToggle={onToggleExpand}
      />
    </button>
  );

  return (
    <div className="flex flex-col">
      <DynamicTooltipTrigger
        className="w-full"
        disabled={isSidebarOpen}
        label={label}
        render={parentElement}
      />
      {hasChildren && (
        <NestedLinksList
          links={nestedLinks}
          currentPathname={currentPathname}
          isSidebarOpen={isSidebarOpen}
          isExpanded={props.isExpanded}
          shouldAnimate={effectiveShouldAnimate}
          onChildMouseDown={handleChildMouseDown}
          onChildClick={handleChildClick}
          onChildWarmNavigationIntent={handleWarmNavigationIntent}
        />
      )}
    </div>
  );
}
