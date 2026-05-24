import { memo } from 'react';
import type { NavigationLinkData } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link';
import type { IconProps } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { DynamicTooltipTrigger } from '@/components/common/dynamic-tooltip-stable';
import { TruncateText } from '@/components/common/truncate-text';
import { ExpandChevron } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/expand-chevron';
import { NestedLinksList } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';
import { buttonVariants } from '@/components/ui/button';
import { NAVIGATION_LINK_PRELOAD_DELAY_MS } from '@/hooks/pages/_app/side-bar/navigation-link/navigation-link.logic';
import { useNavigationLink } from '@/hooks/pages/_app/side-bar/navigation-link/navigation-link';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'duotone',
  className: 'size-5 shrink-0'
};

interface NavigationLinkProps {
  navigationLink: NavigationLinkData;
  linkKey: string;
  sidebar: SidebarHook;
  onNavigate?: () => void;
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
    <TruncateText
      as="p"
      className={cn(
        'text-sm font-medium flex-1 text-start transition-opacity duration-300',
        props.isSidebarOpen ? 'opacity-100' : 'opacity-0'
      )}
    >
      {props.label}
    </TruncateText>
  );
});

function NavigationLinkComponent(props: NavigationLinkProps) {
  const navigationLink = useNavigationLink({
    navigationLink: props.navigationLink,
    linkKey: props.linkKey,
    sidebar: props.sidebar,
    onNavigate: props.onNavigate
  });
  const expandChevron = (
    <ExpandChevron
      isVisible={!!navigationLink.hasChildren && navigationLink.isSidebarOpen}
      rotation={navigationLink.chevronRotation}
      canCollapse={navigationLink.canCollapse}
      rotationTransition={navigationLink.chevronRotationTransition}
      presenceTransition={navigationLink.chevronPresenceTransition}
      onClick={navigationLink.handleExpandChevronClick}
      onMouseDown={navigationLink.handleExpandChevronMouseDown}
    />
  );
  const parentElement = navigationLink.href ? (
    <Link
      to={navigationLink.href}
      preload="intent"
      preloadDelay={NAVIGATION_LINK_PRELOAD_DELAY_MS}
      className={cn(
        buttonVariants({
          variant: navigationLink.isSelfActive ? 'secondary' : 'ghost',
          size: 'md'
        }),
        'w-full justify-start rounded-lg overflow-hidden px-[11px]'
      )}
      onMouseDown={navigationLink.handleParentLinkMouseDown}
      onClick={navigationLink.handleParentLinkClick}
    >
      <NavigationLinkIcon icon={props.navigationLink.icon} />
      <NavigationLinkLabel
        label={navigationLink.label}
        isSidebarOpen={navigationLink.isSidebarOpen}
      />
      {expandChevron}
    </Link>
  ) : (
    <button
      type="button"
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'md' }),
        'justify-start rounded-lg overflow-hidden w-full'
      )}
      onMouseDown={navigationLink.handleParentButtonMouseDown}
    >
      <NavigationLinkIcon icon={props.navigationLink.icon} />
      <NavigationLinkLabel
        label={navigationLink.label}
        isSidebarOpen={navigationLink.isSidebarOpen}
      />
      {expandChevron}
    </button>
  );

  return (
    <div className="flex flex-col">
      <DynamicTooltipTrigger
        className="w-full"
        disabled={navigationLink.isSidebarOpen}
        label={navigationLink.label}
        render={parentElement}
      />
      {navigationLink.hasChildren && navigationLink.nestedLinks && (
        <NestedLinksList
          links={navigationLink.nestedLinks}
          isSidebarOpen={navigationLink.isSidebarOpen}
          isExpanded={navigationLink.isExpanded}
          shouldAnimate={navigationLink.effectiveShouldAnimate}
          onChildMouseDown={navigationLink.handleChildMouseDown}
          onChildClick={navigationLink.handleChildClick}
        />
      )}
    </div>
  );
}

export const NavigationLink = memo(NavigationLinkComponent);
