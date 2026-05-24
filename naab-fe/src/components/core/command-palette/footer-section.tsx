import { memo } from 'react';
import { useCommandState } from 'cmdk';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useBreakpoint } from '@/hooks/common/breakpoint';

interface FooterSectionProps {
  backKey: string;
  canGoBack: boolean;
  drillInKey: string;
  isFetchingNextPage: boolean;
  isFetchingVisibleResults: boolean;
  subLevelItemIds: Set<string>;
}

function FooterShortcut(props: { keyIds: string[]; label: string }) {
  return (
    <div className="flex items-center gap-x-2">
      <KbdGroup>
        {props.keyIds.map((keyId) => (
          <Kbd key={keyId} keyId={keyId} variant="outline" size="md" pressable />
        ))}
      </KbdGroup>
      <span>{props.label}</span>
    </div>
  );
}

export const FooterSection = memo(function FooterSection(
  props: FooterSectionProps
) {
  const translation = useTranslation();
  const { isMobile } = useBreakpoint();
  const isFetching = props.isFetchingVisibleResults || props.isFetchingNextPage;
  const canOpenSubLevel = useCommandState((state) =>
    props.subLevelItemIds.has(state.value)
  );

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
        <FooterShortcut
          keyIds={['arrowup', 'arrowdown']}
          label={translation.t('commandPalette.footer.navigate')}
        />
        <FooterShortcut
          keyIds={['enter']}
          label={translation.t('commandPalette.footer.select')}
        />
        <FooterShortcut
          keyIds={['escape']}
          label={translation.t('commandPalette.footer.close')}
        />
        {canOpenSubLevel && (
          <FooterShortcut
            keyIds={[props.drillInKey.toLowerCase()]}
            label={translation.t('commandPalette.footer.openSubLevel')}
          />
        )}
        {props.canGoBack && (
          <FooterShortcut
            keyIds={[props.backKey.toLowerCase()]}
            label={translation.t('commandPalette.footer.back')}
          />
        )}
      </div>
      {isFetching && <LoadingSpinner size="xxs" removePadding />}
    </div>
  );
});
