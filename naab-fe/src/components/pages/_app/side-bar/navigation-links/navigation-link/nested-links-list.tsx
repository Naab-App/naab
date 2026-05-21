import { type CSSProperties, memo } from 'react';
import type { NestedLink } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';
import { Link, useRouterState } from '@tanstack/react-router';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip-stable';
import { TruncateText } from '@/components/common/truncate-text';
import { isPathActive } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/navigation-link';
import { buttonVariants } from '@/components/ui/button';
import { useDirection } from '@/hooks/common/direction';
import { cn } from '@/utils/common/cn';

interface NestedLinksListProps {
  links: NestedLink[];
  isSidebarOpen: boolean;
  isExpanded: boolean;
  shouldAnimate: boolean;
  onChildMouseDown: (
    event: React.MouseEvent<HTMLAnchorElement>,
    childHref: string
  ) => void;
  onChildClick: (
    event: React.MouseEvent<HTMLAnchorElement>,
    childHref: string
  ) => void;
}

interface NestedLinksListTransitionOptions {
  shouldAnimate: boolean;
}

interface NestedLinkItemProps {
  child: NestedLink;
  isSidebarOpen: boolean;
  labelTransitionClassName: string;
  onChildMouseDown: (
    event: React.MouseEvent<HTMLAnchorElement>,
    childHref: string
  ) => void;
  onChildClick: (
    event: React.MouseEvent<HTMLAnchorElement>,
    childHref: string
  ) => void;
}

interface NestedLinkIconProps {
  icon: NestedLink['icon'];
}

interface NestedLinkLabelProps {
  label: string;
  isSidebarOpen: boolean;
  labelTransitionClassName: string;
}

const ROW_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
const ROW_MS = 400;
const EDGE_MS = 300;
const LABEL_TRANSITION_CLASS_NAME =
  'transition-[opacity,width,margin] duration-300';
const NESTED_LINK_PRELOAD_DELAY_MS = 80;
const GUTTER_TRANSITION = [
  `margin-inline-start ${EDGE_MS}ms ${ROW_EASE}`,
  `margin-top ${EDGE_MS}ms ${ROW_EASE}`
].join(', ');
const CONTENT_PAD_TRANSITION = `padding-inline-start ${EDGE_MS}ms ${ROW_EASE}`;

function resolveNestedLinksListTransitions(
  options: NestedLinksListTransitionOptions
) {
  const isInstant = !options.shouldAnimate;

  return {
    isInstant,
    rowTransition: isInstant
      ? 'none'
      : `grid-template-rows ${ROW_MS}ms ${ROW_EASE}`,
    gutterTransition: GUTTER_TRANSITION,
    contentPadTransition: CONTENT_PAD_TRANSITION,
    lineOpacityTransition: isInstant
      ? 'none'
      : `opacity ${EDGE_MS}ms ${ROW_EASE}`,
    labelTransitionClassName: LABEL_TRANSITION_CLASS_NAME
  };
}

const NestedLinkIcon = memo(function NestedLinkIcon(
  props: NestedLinkIconProps
) {
  const Icon = props.icon;

  return <Icon weight="duotone" className="size-4 shrink-0" />;
});

const NestedLinkLabel = memo(function NestedLinkLabel(
  props: NestedLinkLabelProps
) {
  return (
    <TruncateText
      as="p"
      className={cn(
        'text-sm font-medium text-start',
        props.labelTransitionClassName,
        props.isSidebarOpen ? 'opacity-100 w-full ms-2' : 'opacity-0 w-0 ms-0'
      )}
    >
      {props.label}
    </TruncateText>
  );
});

const NestedLinkItem = memo(function NestedLinkItem(
  props: NestedLinkItemProps
) {
  const isChildLinkActive = useRouterState({
    select: (state) => isPathActive(state.location.pathname, props.child.href)
  });

  const nestedLink = (
    <Link
      to={props.child.href}
      preload="intent"
      preloadDelay={NESTED_LINK_PRELOAD_DELAY_MS}
      className={cn(
        buttonVariants({
          variant: isChildLinkActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'justify-start rounded-lg overflow-hidden h-[34px] px-[11px]'
      )}
      onMouseDown={(event) => {
        if (isChildLinkActive) {
          event.preventDefault();

          return;
        }

        props.onChildMouseDown(event, props.child.href);
      }}
      onClick={(event) => {
        if (isChildLinkActive) {
          event.preventDefault();

          return;
        }

        props.onChildClick(event, props.child.href);
      }}
    >
      <NestedLinkIcon icon={props.child.icon} />
      <NestedLinkLabel
        label={props.child.label}
        isSidebarOpen={props.isSidebarOpen}
        labelTransitionClassName={props.labelTransitionClassName}
      />
    </Link>
  );

  return (
    <div>
      <DynamicTooltipTrigger
        className="w-full"
        disabled={props.isSidebarOpen}
        label={props.child.label}
        render={nestedLink}
      />
    </div>
  );
});

function NestedLinksListComponent(props: NestedLinksListProps) {
  const direction = useDirection();
  const expanded = props.isExpanded;
  const edgeSpacingVisible = props.isSidebarOpen;
  const edgeVisible = expanded && edgeSpacingVisible;
  const transitions = resolveNestedLinksListTransitions({
    shouldAnimate: props.shouldAnimate
  });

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

  return (
    <div
      className="grid min-h-0"
      style={{
        gridTemplateRows: expanded ? '1fr' : '0fr',
        transition: transitions.rowTransition
      }}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex min-h-0 flex-row" style={gutterStyle}>
          <div
            className="pointer-events-none w-px min-h-0 shrink-0 self-stretch rounded-full"
            style={lineStyle}
          />
          <div
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 overflow-hidden"
            style={contentStyle}
          >
            {props.links.map((child) => (
              <NestedLinkItem
                key={child.href}
                child={child}
                isSidebarOpen={props.isSidebarOpen}
                labelTransitionClassName={transitions.labelTransitionClassName}
                onChildMouseDown={props.onChildMouseDown}
                onChildClick={props.onChildClick}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export const NestedLinksList = memo(NestedLinksListComponent);
