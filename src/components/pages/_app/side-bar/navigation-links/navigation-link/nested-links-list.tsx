import type { Icon } from '@phosphor-icons/react';
import type { CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import { isPathActive } from '@/components/pages/_app/side-bar/navigation-links/navigation-link';
import { buttonVariants } from '@/components/ui/button';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { useDirection } from '@/hooks/common/use-direction';
import { cn } from '@/utils/common/cn';

interface NestedLink {
  icon: Icon;
  label: string;
  href: string;
}

interface NestedLinksListProps {
  links: NestedLink[];
  currentPathname: string;
  isSidebarOpen: boolean;
  isExpanded: boolean;
  reduceMotion: boolean;
  onChildMouseDown: (
    event: React.MouseEvent<HTMLAnchorElement>,
    childHref: string
  ) => void;
  onChildClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  onChildPointerEnter: (childHref: string) => void;
}

const ROW_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
const ROW_MS = 400;
const EDGE_MS = 300;

export function NestedLinksList(props: NestedLinksListProps) {
  const direction = useDirection();
  const tooltipSide = direction === 'rtl' ? 'left' : 'right';
  const expanded = props.isExpanded;
  const edgeVisible = expanded && props.isSidebarOpen;
  const instant = props.reduceMotion;

  const rowTransition = instant
    ? 'none'
    : `grid-template-rows ${ROW_MS}ms ${ROW_EASE}`;
  const gutterTransition = instant
    ? 'none'
    : `margin-inline-start ${EDGE_MS}ms ${ROW_EASE}, margin-top ${EDGE_MS}ms ${ROW_EASE}`;
  const contentPadTransition = instant
    ? 'none'
    : `padding-inline-start ${EDGE_MS}ms ${ROW_EASE}`;
  const lineOpacityTransition = instant
    ? 'none'
    : `opacity ${EDGE_MS}ms ${ROW_EASE}`;

  const gutterStyle: CSSProperties = {
    marginInlineStart: edgeVisible ? 14 : 0,
    marginTop: expanded ? 4 : 0,
    transition: gutterTransition
  };

  const contentStyle: CSSProperties = {
    paddingInlineStart: edgeVisible ? 8 : 0,
    transition: contentPadTransition
  };

  const lineStyle: CSSProperties = {
    opacity: edgeVisible ? 1 : 0,
    transition: lineOpacityTransition,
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
        transition: rowTransition
      }}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex min-h-0 flex-row" style={gutterStyle}>
          <div
            aria-hidden
            className="pointer-events-none w-px min-h-0 shrink-0 self-stretch rounded-full"
            style={lineStyle}
          />
          <div
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 overflow-hidden"
            style={contentStyle}
          >
            {props.links.map((child) => {
              const ChildIcon = child.icon;
              const isChildLinkActive = isPathActive(
                props.currentPathname,
                child.href
              );

              const nestedLink = (
                <Link
                  to={child.href}
                  aria-label={props.isSidebarOpen ? undefined : child.label}
                  className={cn(
                    buttonVariants({
                      variant: isChildLinkActive ? 'secondary' : 'ghost',
                      size: 'md'
                    }),
                    'justify-start rounded-lg overflow-hidden h-[34px] px-2.5'
                  )}
                  onMouseDown={(event) =>
                    props.onChildMouseDown(event, child.href)
                  }
                  onClick={props.onChildClick}
                  onPointerEnter={() => props.onChildPointerEnter(child.href)}
                >
                  <ChildIcon weight="duotone" className="size-4 shrink-0" />
                  <p
                    aria-hidden={!props.isSidebarOpen}
                    className={cn(
                      'text-sm font-medium text-start whitespace-nowrap overflow-hidden transition-[opacity,width,margin] duration-300',
                      props.isSidebarOpen
                        ? 'opacity-100 w-full ms-2'
                        : 'opacity-0 w-0 ms-0'
                    )}
                  >
                    {child.label}
                  </p>
                </Link>
              );

              return (
                <div key={child.href}>
                  <Tooltip disabled={props.isSidebarOpen}>
                    <TooltipTrigger className="w-full" render={nestedLink} />
                    <TooltipPopup
                      side={tooltipSide}
                      sideOffset={8}
                      className="max-w-xs whitespace-normal"
                    >
                      {child.label}
                    </TooltipPopup>
                  </Tooltip>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
