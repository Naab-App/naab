type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning';

export interface TabPatientInformationItem {
  label: string;
  value: string;
  href?: string;
  phoneDialRaw?: string;
  isMonospace?: boolean;
  isPlaceholder?: boolean;
  badgeVariant?: BadgeVariant;
  action?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
}
