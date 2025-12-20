import {
  ArrowDownIcon,
  ArrowElbowDownLeftIcon,
  ArrowUpIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import LoadingSpinner from '@/components/common/loading-spinner';
import { Kbd, KbdGroup } from '@/components/ui/kbd';

interface FooterSectionProps {
  isFetching?: boolean;
}

export function FooterSection(props: FooterSectionProps) {
  const translation = useTranslation();

  return (
    <div className="flex items-center justify-between border-t border-border-subtle px-5 py-3 text-xs bg-background-surface">
      <div className="flex items-center gap-x-4 text-text-tertiary">
        <div className="flex items-center gap-x-2">
          <KbdGroup>
            <Kbd variant="outline" size="md">
              <ArrowUpIcon weight="bold" className="text-text-tertiary" />
            </Kbd>
            <Kbd variant="outline" size="md">
              <ArrowDownIcon weight="bold" className="text-text-tertiary" />
            </Kbd>
          </KbdGroup>
          <span>{translation.t('commandPalette.footer.navigate')}</span>
        </div>
        <div className="flex items-center gap-x-2">
          <KbdGroup>
            <Kbd variant="outline" size="md">
              <ArrowElbowDownLeftIcon
                weight="bold"
                className="text-text-tertiary"
              />
            </Kbd>
          </KbdGroup>
          <span>{translation.t('commandPalette.footer.select')}</span>
        </div>
        <div className="flex items-center gap-x-2">
          <KbdGroup>
            <Kbd variant="outline" size="md">
              Esc
            </Kbd>
          </KbdGroup>
          <span>{translation.t('commandPalette.footer.close')}</span>
        </div>
      </div>
      <div className="flex items-center">
        {props.isFetching && <LoadingSpinner size="xxs" removePadding />}
      </div>
    </div>
  );
}
