import { useCallback, useEffect, useRef, useState } from 'react';

import { CaretRightIcon, type Icon, type IconProps } from '@phosphor-icons/react';
import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'framer-motion';

import { buttonVariants } from '@/components/ui/button';
import { useDirection } from '@/hooks/common';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

function normalizePath(path: string) {
  if (path === '/') return '/';
  return path.replace(/\/+$/, '');
}

const RELATED_ROUTES: Record<string, string[]> = {
  '/patients': ['/treatment-plan']
};

function isPathActive(currentPath: string, targetPath: string) {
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
}

export function NavigationLink(props: NavigationLinkProps) {
  const router = useRouter();
  const direction = useDirection();
  const isInitialLoad = useRef(true);
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const { href, nestedLinks, onNavigate, icon: IconComponent } = props;
  const hasChildren = nestedLinks && nestedLinks.length > 0;
  const isActive = href ? isPathActive(currentPathname, href) : false;
  const isChildActive = hasChildren
    ? nestedLinks.some((child) => isPathActive(currentPathname, child.href))
    : false;

  const [isExpanded, setIsExpanded] = useState(isChildActive);
  const isRtl = direction === 'rtl';
  const chevronRotation = isExpanded ? 90 : isRtl ? 180 : 0;

  useEffect(() => {
    const timer = setTimeout(() => {
      isInitialLoad.current = false;
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isChildActive) {
      setIsExpanded(true);
    }
  }, [isChildActive]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (hasChildren) {
        setIsExpanded((prev) => !prev);
        if (href) {
          router.navigate({ to: href });
          onNavigate?.();
        }
      } else if (href) {
        router.navigate({ to: href });
        onNavigate?.();
      }
    },
    [router, href, onNavigate, hasChildren]
  );

  const handleChildClick = useCallback(
    (e: React.MouseEvent, childHref: string) => {
      e.preventDefault();
      router.navigate({ to: childHref });
      onNavigate?.();
    },
    [router, onNavigate]
  );

  const parentElement = href ? (
    <Link
      to={href}
      preload={false}
      className={cn(
        buttonVariants({
          variant: isActive || isChildActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'justify-start rounded-lg overflow-hidden'
      )}
      onClick={handleClick}
    >
      <IconComponent {...DEFAULT_ICON_PROPS} />
      <p
        className={cn(
          'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.label}
      </p>
      {hasChildren && props.sidebar.isOpen && (
        <motion.div
          initial={false}
          animate={{ rotate: chevronRotation }}
          transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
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
          variant: isChildActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'justify-start rounded-lg overflow-hidden w-full'
      )}
      onClick={handleClick}
    >
      <IconComponent {...DEFAULT_ICON_PROPS} />
      <p
        className={cn(
          'text-sm font-medium flex-1 text-start whitespace-nowrap transition-opacity duration-300',
          props.sidebar.isOpen ? 'opacity-100' : 'opacity-0'
        )}
      >
        {props.label}
      </p>
      {hasChildren && props.sidebar.isOpen && (
        <motion.div
          initial={false}
          animate={{ rotate: chevronRotation }}
          transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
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
        {hasChildren && isExpanded && props.sidebar.isOpen && (
          <motion.div
            initial={
              isInitialLoad.current
                ? false
                : { height: 0, opacity: 0, marginTop: 0 }
            }
            animate={{ height: 'auto', opacity: 1, marginTop: 4 }}
            exit={{ height: 0, opacity: 0, marginTop: 0 }}
            transition={{
              duration: isInitialLoad.current ? 0 : 0.4,
              ease: [0.4, 0, 0.2, 1]
            }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-1 ms-3.5 ps-2 border-s border-border">
              <AnimatePresence mode="popLayout">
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
                        isInitialLoad.current
                          ? false
                          : { opacity: 0, filter: 'blur(2px)' }
                      }
                      animate={{ opacity: 1, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, filter: 'blur(2px)' }}
                      transition={{
                        duration: isInitialLoad.current ? 0 : 0.2,
                        delay: isInitialLoad.current ? 0 : index * 0.03,
                        ease: [0.25, 0.46, 0.45, 0.94]
                      }}
                      layout
                    >
                      <Link
                        to={child.href}
                        preload={false}
                        className={cn(
                          buttonVariants({
                            variant: isChildLinkActive ? 'secondary' : 'ghost',
                            size: 'md'
                          }),
                          'justify-start rounded-lg overflow-hidden h-[34px] px-2.5'
                        )}
                        onClick={(e) => handleChildClick(e, child.href)}
                      >
                        <ChildIcon weight="duotone" className="size-4 shrink-0" />
                        <p className="text-sm font-medium flex-1 text-start whitespace-nowrap">
                          {child.label}
                        </p>
                      </Link>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
