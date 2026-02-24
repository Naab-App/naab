import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';

const ARROW_KEY_ID_MAP: Record<string, string> = {
  ArrowLeft: 'arrowleft',
  ArrowRight: 'arrowright',
  ArrowUp: 'arrowup',
  ArrowDown: 'arrowdown'
};

interface FooterSectionProps {
  isFetchingVisibleResults: boolean;
  isFetchingNextPage: boolean;
  canOpenSubLevel: boolean;
  canGoBack: boolean;
  drillInKey: string;
  backKey: string;
}

export const FooterSection = memo(function FooterSection(
  props: FooterSectionProps
) {
  const translation = useTranslation();
  const { isMobile } = useBreakpoint();
  const isFetching = props.isFetchingVisibleResults || props.isFetchingNextPage;
  const drillInKeyId = ARROW_KEY_ID_MAP[props.drillInKey] ?? 'arrowleft';
  const backKeyId = ARROW_KEY_ID_MAP[props.backKey] ?? 'arrowright';

  if (isMobile) {
    return isFetching ? (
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
            <Kbd keyId="arrowup" variant="outline" size="md" pressable />
            <Kbd keyId="arrowdown" variant="outline" size="md" pressable />
          </KbdGroup>
          <span>{translation.t('commandPalette.footer.navigate')}</span>
        </div>
        <div className="flex items-center gap-x-2">
          <KbdGroup>
            <Kbd keyId="enter" variant="outline" size="md" pressable />
          </KbdGroup>
          <span>{translation.t('commandPalette.footer.select')}</span>
        </div>
        <div className="flex items-center gap-x-2">
          <KbdGroup>
            <Kbd keyId="escape" variant="outline" size="md" pressable />
          </KbdGroup>
          <span>{translation.t('commandPalette.footer.close')}</span>
        </div>
        {props.canOpenSubLevel && (
          <div className="flex items-center gap-x-2">
            <KbdGroup>
              <Kbd keyId={drillInKeyId} variant="outline" size="md" pressable />
            </KbdGroup>
            <span>{translation.t('commandPalette.footer.openSubLevel')}</span>
          </div>
        )}
        {props.canGoBack && (
          <div className="flex items-center gap-x-2">
            <KbdGroup>
              <Kbd keyId={backKeyId} variant="outline" size="md" pressable />
            </KbdGroup>
            <span>{translation.t('commandPalette.footer.back')}</span>
          </div>
        )}
      </div>
      <div className="flex items-center">
        {isFetching && <LoadingSpinner size="xxs" removePadding />}
      </div>
    </div>
  );
});
