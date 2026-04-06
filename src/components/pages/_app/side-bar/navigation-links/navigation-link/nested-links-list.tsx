import type { Icon } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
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
  shouldAnimate: boolean;
  reduceMotion: boolean;
  expandTransition: {
    duration: number;
    ease?: readonly [number, number, number, number];
  };
  innerTransition: {
    duration: number;
    ease?: readonly [number, number, number, number];
  };
  onChildMouseDown: (
    event: React.MouseEvent<HTMLAnchorElement>,
    childHref: string
  ) => void;
  onChildClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  onChildPointerEnter: (childHref: string) => void;
}

export function NestedLinksList(props: NestedLinksListProps) {
  const direction = useDirection();
  const tooltipSide = direction === 'rtl' ? 'left' : 'right';

  return (
    <AnimatePresence initial={false}>
      {props.isExpanded && (
        <motion.div
          initial={
            !props.shouldAnimate
              ? false
              : { height: 0, opacity: 0, marginTop: 0 }
          }
          animate={{ height: 'auto', opacity: 1, marginTop: 4 }}
          exit={{ height: 0, opacity: 0, marginTop: 0 }}
          transition={props.expandTransition}
          className="overflow-hidden"
        >
          <motion.div
            initial={false}
            animate={{
              marginInlineStart: props.isSidebarOpen ? 14 : 0,
              paddingInlineStart: props.isSidebarOpen ? 8 : 0,
              borderInlineStartWidth: props.isSidebarOpen ? 1 : 0
            }}
            transition={props.innerTransition}
            className="flex flex-col gap-1 border-s border-border"
          >
            <AnimatePresence>
              {props.links.map((child, index) => {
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
                    onPointerEnter={() =>
                      props.onChildPointerEnter(child.href)
                    }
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
                  <motion.div
                    key={child.href}
                    initial={
                      !props.shouldAnimate || props.reduceMotion
                        ? false
                        : { opacity: 0, filter: 'blur(2px)' }
                    }
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, filter: 'blur(2px)' }}
                    transition={
                      props.reduceMotion
                        ? { duration: 0, delay: 0 }
                        : {
                            duration: !props.shouldAnimate ? 0 : 0.2,
                            delay: !props.shouldAnimate ? 0 : index * 0.03,
                            ease: [0.25, 0.46, 0.45, 0.94] as const
                          }
                    }
                  >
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
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
