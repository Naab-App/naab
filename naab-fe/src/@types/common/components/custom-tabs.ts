export interface Tab {
  label: string;
  value: string;
}

interface CustomTabsBaseProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (value: string) => void;
  onTabHover?: (value: string) => void;
  isDisabled?: boolean;
  tabMinWidth?: number;
  tabMaxWidth?: number;
  noNegativeMargin?: boolean;
  inlineBleedClassName?: string;
}

export type CustomTabsProps =
  | (CustomTabsBaseProps & { showAllTab?: false; allLabel?: never })
  | (CustomTabsBaseProps & { showAllTab: true; allLabel: string });
