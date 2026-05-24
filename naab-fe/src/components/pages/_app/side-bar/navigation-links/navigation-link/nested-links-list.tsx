import { memo } from 'react';
import type { NestedLink } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';
import { Link, useRouterState } from '@tanstack/react-router';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip-stable';
import { TruncateText } from '@/components/common/truncate-text';
import { buttonVariants } from '@/components/ui/button';
import { useNestedLinksList } from '@/hooks/pages/_app/side-bar/navigation-link/nested-links-list';
import { NESTED_LINK_PRELOAD_DELAY_MS } from '@/hooks/pages/_app/side-bar/navigation-link/nested-links-list.logic';
import { cn } from '@/utils/common/cn';
import { isRoutePathActive } from '@/utils/core/pathname';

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
    select: (state) =>
      isRoutePathActive(state.location.pathname, props.child.href)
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
  const nestedLinksList = useNestedLinksList({
    links: props.links,
    isSidebarOpen: props.isSidebarOpen,
    isExpanded: props.isExpanded,
    shouldAnimate: props.shouldAnimate
  });

  return (
    <div className="grid min-h-0" style={nestedLinksList.gridStyle}>
      <div className="min-h-0 overflow-hidden">
        <div
          className="flex min-h-0 flex-row"
          style={nestedLinksList.gutterStyle}
        >
          <div
            className="pointer-events-none w-px min-h-0 shrink-0 self-stretch rounded-full"
            style={nestedLinksList.lineStyle}
          />
          <div
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 overflow-hidden"
            style={nestedLinksList.contentStyle}
          >
            {nestedLinksList.links.map((child) => (
              <NestedLinkItem
                key={child.href}
                child={child}
                isSidebarOpen={nestedLinksList.isSidebarOpen}
                labelTransitionClassName={
                  nestedLinksList.labelTransitionClassName
                }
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
