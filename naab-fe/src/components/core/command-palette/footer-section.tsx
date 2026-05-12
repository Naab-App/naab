import { memo } from 'react';
import { useCommandState } from 'cmdk';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useBreakpoint } from '@/hooks/common/breakpoint';

const ARROW_KEY_ID_MAP: Record<string, string> = {
  ArrowLeft: 'arrowleft',
  ArrowRight: 'arrowright',
  ArrowUp: 'arrowup',
  ArrowDown: 'arrowdown'
};

interface FooterSectionProps {
  backKey: string;
  canGoBack: boolean;
  drillInKey: string;
  isFetchingNextPage: boolean;
  isFetchingVisibleResults: boolean;
  subLevelItemIds: Set<string>;
}

interface FooterShortcutProps {
  keyId: string;
  label: string;
}

const FooterShortcut = memo(function FooterShortcut(
  props: FooterShortcutProps
) {
  return (
    <div className="flex items-center gap-x-2">
      <KbdGroup>
        <Kbd keyId={props.keyId} variant="outline" size="md" pressable />
      </KbdGroup>
      <span>{props.label}</span>
    </div>
  );
});

const FooterNavigateShortcut = memo(function FooterNavigateShortcut(props: {
  label: string;
}) {
  return (
    <div className="flex items-center gap-x-2">
      <KbdGroup>
        <Kbd keyId="arrowup" variant="outline" size="md" pressable />
        <Kbd keyId="arrowdown" variant="outline" size="md" pressable />
      </KbdGroup>
      <span>{props.label}</span>
    </div>
  );
});

function FooterOpenSubLevelShortcut(props: {
  keyId: string;
  label: string;
  subLevelItemIds: Set<string>;
}) {
  const canOpenSubLevel = useCommandState((state) =>
    props.subLevelItemIds.has(state.value)
  );

  return canOpenSubLevel ? (
    <FooterShortcut keyId={props.keyId} label={props.label} />
  ) : null;
}

export const FooterSection = memo(function FooterSection(
  props: FooterSectionProps
) {
  const translation = useTranslation();
  const { isMobile } = useBreakpoint();
  const isFetching = props.isFetchingVisibleResults || props.isFetchingNextPage;
  const drillInKeyId = ARROW_KEY_ID_MAP[props.drillInKey] ?? 'arrowright';
  const backKeyId = ARROW_KEY_ID_MAP[props.backKey] ?? 'arrowleft';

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
        <FooterNavigateShortcut
          label={translation.t('commandPalette.footer.navigate')}
        />
        <FooterShortcut
          keyId="enter"
          label={translation.t('commandPalette.footer.select')}
        />
        <FooterShortcut
          keyId="escape"
          label={translation.t('commandPalette.footer.close')}
        />
        <FooterOpenSubLevelShortcut
          keyId={drillInKeyId}
          label={translation.t('commandPalette.footer.openSubLevel')}
          subLevelItemIds={props.subLevelItemIds}
        />
        {props.canGoBack && (
          <FooterShortcut
            keyId={backKeyId}
            label={translation.t('commandPalette.footer.back')}
          />
        )}
      </div>
      <div className="flex items-center">
        {isFetching && <LoadingSpinner size="xxs" removePadding />}
      </div>
    </div>
  );
});
