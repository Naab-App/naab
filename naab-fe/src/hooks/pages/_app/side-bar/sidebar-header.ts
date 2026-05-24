import { CaretDoubleLeftIcon, CaretDoubleRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/hooks/common/direction';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

interface SidebarHeaderProps {
  sidebar: SidebarHook;
}

export type SidebarHeaderHook = ReturnType<typeof useSidebarHeader>;

export function useSidebarHeader(props: SidebarHeaderProps) {
  const { t } = useTranslation();
  const direction = useDirection();
  const isExpanded = props.sidebar.isOpen || props.sidebar.isTablet;
  const isCollapsedVisual = !isExpanded;
  const sidebarActionLabel = props.sidebar.canExpand
    ? t('sidebar.expandSidebar')
    : t('sidebar.collapseSidebar');
  const isRtl = direction === 'rtl';
  const ExpandIcon = isRtl ? CaretDoubleLeftIcon : CaretDoubleRightIcon;
  const CollapseIcon = isRtl ? CaretDoubleRightIcon : CaretDoubleLeftIcon;
  const showLogo = props.sidebar.isOpen || props.sidebar.isTablet;
  const showExpandIcon = !showLogo;
  const tooltipDisabled = props.sidebar.isOpen;

  return {
    sidebar: props.sidebar,
    isCollapsedVisual,
    sidebarActionLabel,
    ExpandIcon,
    CollapseIcon,
    showLogo,
    showExpandIcon,
    tooltipDisabled
  };
}
