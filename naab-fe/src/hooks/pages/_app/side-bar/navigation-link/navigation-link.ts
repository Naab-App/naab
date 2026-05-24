import { useCallback, useRef } from 'react';
import type { NavigationLinkData } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link';
import { useNavigate, useRouter, useRouterState } from '@tanstack/react-router';
import { useDirection } from '@/hooks/common/direction';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import {
  canHandleSidebarPointerNavigation,
  CHEVRON_PRESENCE_TRANSITION,
  CHEVRON_PRESENCE_TRANSITION_INSTANT,
  CHEVRON_ROTATION_TRANSITION,
  CHEVRON_ROTATION_TRANSITION_INSTANT,
  isExactPath,
  resolveChevronRotation,
  resolveNavigationLinkShouldAnimate
} from '@/hooks/pages/_app/side-bar/navigation-link/navigation-link.logic';
import { useSidebarNavStore } from '@/stores/sidebar-nav';
import { isRoutePathActive } from '@/utils/core/pathname';

interface UseNavigationLinkOptions {
  navigationLink: NavigationLinkData;
  linkKey: string;
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export type NavigationLinkHook = ReturnType<typeof useNavigationLink>;

export function useNavigationLink(options: UseNavigationLinkOptions) {
  const router = useRouter();
  const navigate = useNavigate();
  const {
    href,
    label,
    nestedLinks
  } = options.navigationLink;
  const hasChildren = !!nestedLinks?.length;
  const isExpanded = useSidebarNavStore((state) =>
    hasChildren ? state.expandedKeys.includes(options.linkKey) : false
  );
  const initiallyExpanded = useRef(isExpanded);
  const previousSidebarOpen = useRef(options.sidebar.isOpen);
  const hasCollapsedOnce = useRef(false);
  const suppressParentPointerClickRef = useRef(false);
  const setExpandedKeysWithContext = useSidebarNavStore(
    (state) => state.setExpandedKeysWithContext
  );
  const isActive = useRouterState({
    select: (state) =>
      href ? isRoutePathActive(state.location.pathname, href) : false
  });
  const isChildActive = useRouterState({
    select: (state) =>
      hasChildren
        ? nestedLinks.some((child) =>
            isRoutePathActive(state.location.pathname, child.href)
          )
        : false
  });

  if (!isExpanded && initiallyExpanded.current) {
    hasCollapsedOnce.current = true;
  }

  const shouldAnimate = initiallyExpanded.current
    ? hasCollapsedOnce.current
    : true;
  const expansionMode = useSidebarNavStore((state) =>
    hasChildren ? state.expansionMode : 'pathname'
  );
  const pathnameFromSidebar = useSidebarNavStore((state) =>
    hasChildren ? state.pathnameExpansionFromSidebar : false
  );
  const isSidebarOpen = options.sidebar.isOpen;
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
  const chevronRotation = resolveChevronRotation(isExpanded, isRtl);
  const isSelfActive = isActive && !isChildActive;
  const canCollapse = !isChildActive || !isExpanded;

  const onToggleExpand = useCallback(() => {
    setExpandedKeysWithContext(
      (previousKeys) =>
        previousKeys.includes(options.linkKey)
          ? previousKeys.filter((key) => key !== options.linkKey)
          : [...previousKeys, options.linkKey],
      { mode: 'toggle' }
    );
  }, [options.linkKey, setExpandedKeysWithContext]);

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
      if (!href || !canHandleSidebarPointerNavigation(event)) {
        return;
      }

      suppressParentPointerClickRef.current = true;
      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      options.onNavigate?.();
      void navigate({ to: href });
    },
    [href, navigate, options.onNavigate, shouldSkipParentNavigation]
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

      if (!href || !canHandleSidebarPointerNavigation(event)) {
        return;
      }

      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      options.onNavigate?.();
      void navigate({ to: href });
    },
    [href, navigate, options.onNavigate, shouldSkipParentNavigation]
  );

  const handleParentButtonMouseDown = useCallback(() => {
    if (hasChildren) {
      onToggleExpand();

      return;
    }
    options.onNavigate?.();
  }, [hasChildren, onToggleExpand, options.onNavigate]);

  const handleExpandChevronClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      onToggleExpand();
    },
    [onToggleExpand]
  );

  const handleExpandChevronMouseDown = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
    },
    []
  );

  const suppressChildPointerClickRef = useRef(false);

  const handleChildMouseDown = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>, childHref: string) => {
      if (!canHandleSidebarPointerNavigation(event)) {
        return;
      }

      suppressChildPointerClickRef.current = true;
      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      options.onNavigate?.();
      void navigate({ to: childHref });
    },
    [navigate, options.onNavigate]
  );

  const handleChildClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>, childHref: string) => {
      if (suppressChildPointerClickRef.current) {
        suppressChildPointerClickRef.current = false;
        event.preventDefault();

        return;
      }

      if (!canHandleSidebarPointerNavigation(event)) {
        return;
      }

      event.preventDefault();
      useSidebarNavStore.getState().markPendingSidebarNavigation();
      options.onNavigate?.();
      void navigate({ to: childHref });
    },
    [navigate, options.onNavigate]
  );

  return {
    href,
    label,
    nestedLinks,
    hasChildren,
    isExpanded,
    isSidebarOpen,
    isSelfActive,
    canCollapse,
    chevronRotation,
    chevronRotationTransition,
    chevronPresenceTransition,
    effectiveShouldAnimate,
    onToggleExpand,
    handleParentLinkMouseDown,
    handleParentLinkClick,
    handleParentButtonMouseDown,
    handleExpandChevronClick,
    handleExpandChevronMouseDown,
    handleChildMouseDown,
    handleChildClick
  };
}
