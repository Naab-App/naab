import { type CSSProperties, useMemo } from 'react';
import type { NestedLink } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';
import { useDirection } from '@/hooks/common/direction';
import { resolveNestedLinksListTransitions } from '@/hooks/pages/_app/side-bar/navigation-link/nested-links-list.logic';

interface UseNestedLinksListOptions {
  links: NestedLink[];
  isSidebarOpen: boolean;
  isExpanded: boolean;
  shouldAnimate: boolean;
}

export type NestedLinksListHook = ReturnType<typeof useNestedLinksList>;

export function useNestedLinksList(options: UseNestedLinksListOptions) {
  const direction = useDirection();
  const edgeSpacingVisible = options.isSidebarOpen;
  const edgeVisible = options.isExpanded && edgeSpacingVisible;
  const transitions = useMemo(
    () =>
      resolveNestedLinksListTransitions({
        shouldAnimate: options.shouldAnimate
      }),
    [options.shouldAnimate]
  );

  const gutterStyle: CSSProperties = {
    marginInlineStart: edgeSpacingVisible ? 14 : 0,
    marginTop: 4,
    transition: transitions.gutterTransition
  };

  const contentStyle: CSSProperties = {
    paddingInlineStart: edgeSpacingVisible ? 8 : 0,
    transition: transitions.contentPadTransition
  };

  const lineStyle: CSSProperties = {
    opacity: edgeVisible ? 1 : 0,
    transition: transitions.lineOpacityTransition,
    backgroundColor: 'var(--color-border)',
    boxShadow:
      direction === 'rtl'
        ? '-1px 0 6px rgba(0, 0, 0, 0.1)'
        : '1px 0 6px rgba(0, 0, 0, 0.1)'
  };

  const gridStyle: CSSProperties = {
    gridTemplateRows: options.isExpanded ? '1fr' : '0fr',
    transition: transitions.rowTransition
  };

  return {
    links: options.links,
    isSidebarOpen: options.isSidebarOpen,
    labelTransitionClassName: transitions.labelTransitionClassName,
    gutterStyle,
    contentStyle,
    lineStyle,
    gridStyle
  };
}
