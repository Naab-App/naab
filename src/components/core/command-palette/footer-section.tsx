import {
  ArrowDownIcon,
  ArrowElbowDownLeftIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useBreakpoint } from '@/hooks/common';

interface FooterSectionProps {
  isFetching?: boolean;
  canGoBack?: boolean;
  canOpenSubLevel?: boolean;
  drillInKey?: 'ArrowLeft' | 'ArrowRight';
  backKey?: 'ArrowLeft' | 'ArrowRight';
}

export function FooterSection(props: FooterSectionProps) {
  const translation = useTranslation();
  const { isMobile } = useBreakpoint();
  const DrillInIcon =
    props.drillInKey === 'ArrowLeft' ? ArrowLeftIcon : ArrowRightIcon;
  const BackIcon =
    props.backKey === 'ArrowLeft' ? ArrowLeftIcon : ArrowRightIcon;

  if (isMobile) {
    return props.isFetching ? (
      <div className="flex items-center justify-center border-t border-border-subtle px-5 py-3 bg-background-surface">
        <LoadingSpinner size="xxs" removePadding />
      </div>
    ) : null;
  }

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
        {props.canOpenSubLevel && (
          <div className="flex items-center gap-x-2">
            <KbdGroup>
              <Kbd variant="outline" size="md">
                <DrillInIcon weight="bold" className="text-text-tertiary" />
              </Kbd>
            </KbdGroup>
            <span>{translation.t('commandPalette.footer.openSubLevel')}</span>
          </div>
        )}
        {props.canGoBack && (
          <div className="flex items-center gap-x-2">
            <KbdGroup>
              <Kbd variant="outline" size="md">
                <BackIcon weight="bold" className="text-text-tertiary" />
              </Kbd>
            </KbdGroup>
            <span>{translation.t('commandPalette.footer.back')}</span>
          </div>
        )}
      </div>
      <div className="flex items-center">
        {props.isFetching && <LoadingSpinner size="xxs" removePadding />}
      </div>
    </div>
  );
}
