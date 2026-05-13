import { memo, useCallback, useRef } from 'react';
import type { NavigationLinkData } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link';
import { queryClient } from '@/lib/convex/client';
import {
  defaultWarmSearchForPath,
  warmRouteDataForPath
} from '@/lib/routing/app-route-data-warmers';
import { requestReservationsPageWarmMount } from '@/lib/routing/reservations-page-module';
import type { IconProps } from '@phosphor-icons/react';
import { useNavigate, useRouter, useRouterState } from '@tanstack/react-router';
import type { AnyRouter } from '@tanstack/react-router';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip-stable';
import { ExpandChevron } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/expand-chevron';
import { NestedLinksList } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';
import { buttonVariants } from '@/components/ui/button';
import { useDirection } from '@/hooks/common/direction';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useSidebarNavStore } from '@/stores/sidebar-nav';
import { cn } from '@/utils/common/cn';
import { isRoutePathActive, normalizePathname } from '@/utils/core/pathname';

export const isPathActive = isRoutePathActive;

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'duotone',
  className: 'size-5 shrink-0'
};
const CHEVRON_EASE = [0.4, 0, 0.2, 1] as const;
const CHEVRON_ROTATION_TRANSITION = {
  duration: 0.3,
  ease: CHEVRON_EASE
} as const;
const CHEVRON_ROTATION_TRANSITION_INSTANT = {
  duration: 0,
  ease: CHEVRON_EASE
} as const;
const CHEVRON_PRESENCE_TRANSITION = CHEVRON_ROTATION_TRANSITION;
const CHEVRON_PRESENCE_TRANSITION_INSTANT = CHEVRON_ROTATION_TRANSITION_INSTANT;
const navigationIntentWarmups = new Map<string, Promise<void>>();

interface NavigationLinkProps {
  navigationLink: NavigationLinkData;
  linkKey: string;
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

type NavigationLinkExpansionMode = 'toggle' | 'pathname';

interface NavigationLinkAnimationOptions {
  expansionMode: NavigationLinkExpansionMode;
  pathnameFromSidebar: boolean;
  shouldAnimateExpansion: boolean;
  hasSidebarOpenChanged: boolean;
}

interface NavigationLinkIconProps {
  icon: NavigationLinkData['icon'];
}

interface NavigationLinkLabelProps {
  label: string;
  isSidebarOpen: boolean;
}

const NavigationLinkIcon = memo(function NavigationLinkIcon(
  props: NavigationLinkIconProps
) {
  const Icon = props.icon;

  return <Icon {...DEFAULT_ICON_PROPS} />;
});

const NavigationLinkLabel = memo(function NavigationLinkLabel(
  props: NavigationLinkLabelProps
) {
  return (
    <p
      className={cn(
        'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
        props.isSidebarOpen ? 'opacity-100' : 'opacity-0'
      )}
    >
      {props.label}
    </p>
  );
});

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

function isExactPath(currentPathname: string, targetPathname: string): boolean {
  return (
    normalizePathname(currentPathname) === normalizePathname(targetPathname)
  );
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

function NavigationLinkComponent(props: NavigationLinkProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const {
    href,
    label,
    icon: NavigationIcon,
    nestedLinks
  } = props.navigationLink;
  const hasChildren = !!nestedLinks?.length;
  const isExpanded = useSidebarNavStore((s) =>
    hasChildren ? s.expandedKeys.includes(props.linkKey) : false
  );
  const initiallyExpanded = useRef(isExpanded);
  const previousSidebarOpen = useRef(props.sidebar.isOpen);
  const hasCollapsedOnce = useRef(false);
  const suppressParentPointerClickRef = useRef(false);
  const suppressChildPointerClickRef = useRef(false);
  const { onNavigate } = props;
  const setExpandedKeysWithContext = useSidebarNavStore(
    (s) => s.setExpandedKeysWithContext
  );
  const isActive = useRouterState({
    select: (state) =>
      href ? isPathActive(state.location.pathname, href) : false
  });
  const isChildActive = useRouterState({
    select: (state) =>
      hasChildren
        ? nestedLinks.some((child) =>
            isPathActive(state.location.pathname, child.href)
          )
        : false
  });

  if (!isExpanded && initiallyExpanded.current) {
    hasCollapsedOnce.current = true;
  }
  const shouldAnimate = initiallyExpanded.current
    ? hasCollapsedOnce.current
    : true;

  const expansionMode = useSidebarNavStore((s) =>
    hasChildren ? s.expansionMode : 'pathname'
  );
  const pathnameFromSidebar = useSidebarNavStore((s) =>
    hasChildren ? s.pathnameExpansionFromSidebar : false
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

  const chevronRotationTransition = effectiveShouldAnimate
    ? CHEVRON_ROTATION_TRANSITION
    : CHEVRON_ROTATION_TRANSITION_INSTANT;
  const chevronPresenceTransition = effectiveShouldAnimate
    ? CHEVRON_PRESENCE_TRANSITION
    : CHEVRON_PRESENCE_TRANSITION_INSTANT;
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const chevronRotation = isExpanded ? 90 : isRtl ? 180 : 0;
  const isSelfActive = isActive && !isChildActive;
  const canCollapse = !isChildActive || !isExpanded;
  const canHandlePointerNavigation = useCallback((event: React.MouseEvent) => {
    return (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    );
  }, []);
  const onToggleExpand = useCallback(() => {
    setExpandedKeysWithContext(
      (prev) =>
        prev.includes(props.linkKey)
          ? prev.filter((key) => key !== props.linkKey)
          : [...prev, props.linkKey],
      { mode: 'toggle' }
    );
  }, [props.linkKey, setExpandedKeysWithContext]);
  const shouldSkipParentNavigation = useCallback(() => {
    return (
      !!href &&
      isSelfActive &&
      isExactPath(router.state.location.pathname, href)
    );
  }, [href, isSelfActive, router]);

  const handleParentLinkMouseDown = useCallback(
    (event: React.MouseEvent) => {
      if (shouldSkipParentNavigation()) {
        suppressParentPointerClickRef.current = true;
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
      navigate,
      onNavigate,
      router,
      shouldSkipParentNavigation
    ]
  );

  const handleParentLinkClick = useCallback(
    (event: React.MouseEvent) => {
      if (suppressParentPointerClickRef.current) {
        suppressParentPointerClickRef.current = false;
        event.preventDefault();

        return;
      }
      if (shouldSkipParentNavigation()) {
        event.preventDefault();

        return;
      }

      if (!href || !canHandlePointerNavigation(event)) return;

      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      onNavigate?.();
      void navigate({ to: href });
    },
    [
      canHandlePointerNavigation,
      href,
      navigate,
      onNavigate,
      shouldSkipParentNavigation
    ]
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
    (event: React.MouseEvent<HTMLAnchorElement>, childHref: string) => {
      if (suppressChildPointerClickRef.current) {
        suppressChildPointerClickRef.current = false;
        event.preventDefault();

        return;
      }

      if (!canHandlePointerNavigation(event)) return;

      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      onNavigate?.();
      void navigate({ to: childHref });
    },
    [canHandlePointerNavigation, navigate, onNavigate]
  );
  const parentElement = href ? (
    <a
      href={href}
      className={cn(
        buttonVariants({
          variant: isSelfActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'w-full justify-start rounded-lg overflow-hidden px-[11px]'
      )}
      onMouseDown={handleParentLinkMouseDown}
      onClick={handleParentLinkClick}
    >
      <NavigationLinkIcon icon={NavigationIcon} />
      <NavigationLinkLabel label={label} isSidebarOpen={isSidebarOpen} />
      <ExpandChevron
        isVisible={!!hasChildren && isSidebarOpen}
        rotation={chevronRotation}
        canCollapse={canCollapse}
        isExpanded={isExpanded}
        rotationTransition={chevronRotationTransition}
        presenceTransition={chevronPresenceTransition}
        onToggle={onToggleExpand}
      />
    </a>
  ) : (
    <button
      type="button"
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'md' }),
        'justify-start rounded-lg overflow-hidden w-full'
      )}
      onMouseDown={handleParentButtonMouseDown}
    >
      <NavigationLinkIcon icon={NavigationIcon} />
      <NavigationLinkLabel label={label} isSidebarOpen={isSidebarOpen} />
      <ExpandChevron
        isVisible={!!hasChildren && isSidebarOpen}
        rotation={chevronRotation}
        canCollapse={canCollapse}
        isExpanded={isExpanded}
        rotationTransition={chevronRotationTransition}
        presenceTransition={chevronPresenceTransition}
        onToggle={onToggleExpand}
      />
    </button>
  );

  return (
    <div className="flex flex-col">
      {isSidebarOpen ? (
        parentElement
      ) : (
        <DynamicTooltipTrigger
          className="w-full"
          label={label}
          render={parentElement}
        />
      )}
      {hasChildren && (
        <NestedLinksList
          links={nestedLinks}
          isSidebarOpen={isSidebarOpen}
          isExpanded={isExpanded}
          shouldAnimate={effectiveShouldAnimate}
          onChildMouseDown={handleChildMouseDown}
          onChildClick={handleChildClick}
        />
      )}
    </div>
  );
}

export const NavigationLink = memo(NavigationLinkComponent);
