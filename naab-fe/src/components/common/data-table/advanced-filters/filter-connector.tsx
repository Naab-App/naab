import type { FilterConnector as FilterConnectorType } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/menu';
import { cn } from '@/utils/common/cn';

interface FilterConnectorProps {
  connector: FilterConnectorType;
  isFirst: boolean;
  isEditable?: boolean;
  onConnectorChange: (connector: FilterConnectorType) => void;
}

const CONNECTOR_KEYS = {
  and: 'common.advancedFilter.and',
  or: 'common.advancedFilter.or'
} as const satisfies Record<FilterConnectorType, string>;

export function FilterConnector(props: FilterConnectorProps) {
  const { t } = useTranslation();

  if (props.isFirst) {
    return (
      <span className="text-sm font-medium text-text-tertiary w-12 shrink-0 text-center whitespace-nowrap">
        <TruncateText>{t('common.advancedFilter.where')}</TruncateText>
      </span>
    );
  }

  const slot =
    'flex items-center justify-center text-sm font-medium rounded-lg px-2.5 py-1 w-12 shrink-0 whitespace-nowrap';
  const label = t(CONNECTOR_KEYS[props.connector]);

  if (!props.isEditable) {
    return (
      <span className={cn(slot, 'text-text-secondary bg-background-elevated border border-border-default')}>
        <TruncateText>{label}</TruncateText>
      </span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(slot, 'text-primary bg-primary/10 hover:bg-primary/15 transition-colors cursor-pointer')}>
        <TruncateText>{label}</TruncateText>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {(['and', 'or'] as const).map((connector) => (
          <DropdownMenuItem key={connector} onClick={() => props.onConnectorChange(connector)}>
            <TruncateText>{t(CONNECTOR_KEYS[connector])}</TruncateText>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
