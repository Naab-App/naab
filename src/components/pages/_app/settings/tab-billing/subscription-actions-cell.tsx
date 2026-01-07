import { CreditCardIcon, DotsThreeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';

interface SubscriptionActionsCellProps {
  onManage: () => void;
}

export function SubscriptionActionsCell(props: SubscriptionActionsCellProps) {
  const { t } = useTranslation();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="equal" className="size-8">
          <DotsThreeIcon className="size-5 text-text-secondary" weight="bold" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 p-1">
        <button
          type="button"
          className="flex items-center gap-x-2 w-full px-3 py-2 text-sm text-text-primary hover:bg-background-surface rounded-md transition-colors"
          onClick={props.onManage}
        >
          <CreditCardIcon className="size-4" />
          {t('settings.billing.history.actions.manage')}
        </button>
      </PopoverContent>
    </Popover>
  );
}
