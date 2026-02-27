import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import type { CommandPaletteHook } from '@/hooks/core/command-palette';

const ARROW_KEY_ID_MAP: Record<string, string> = {
  ArrowLeft: 'arrowleft',
  ArrowRight: 'arrowright',
  ArrowUp: 'arrowup',
  ArrowDown: 'arrowdown'
};

function flipHorizontalArrowKeyId(keyId: string): string {
  if (keyId === 'arrowleft') return 'arrowright';
  if (keyId === 'arrowright') return 'arrowleft';

  return keyId;
}

interface FooterSectionProps {
  commandPalette: CommandPaletteHook;
}

export function FooterSection(props: FooterSectionProps) {
  const translation = useTranslation();
  const { isMobile } = useBreakpoint();
  const direction = useDirection();
  const isFetching =
    props.commandPalette.isFetchingVisibleResults ||
    props.commandPalette.isFetchingNextPage;
  const drillInKeyId =
    ARROW_KEY_ID_MAP[props.commandPalette.drillInKey] ?? 'arrowleft';
  const backKeyId =
    ARROW_KEY_ID_MAP[props.commandPalette.backKey] ?? 'arrowright';
  const shouldFlipHorizontalArrows = direction === 'ltr';
  const displayedDrillInKeyId = shouldFlipHorizontalArrows
    ? flipHorizontalArrowKeyId(drillInKeyId)
    : drillInKeyId;
  const displayedBackKeyId = shouldFlipHorizontalArrows
    ? flipHorizontalArrowKeyId(backKeyId)
    : backKeyId;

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
        {props.commandPalette.canOpenSubLevel && (
          <div className="flex items-center gap-x-2">
            <KbdGroup>
              <Kbd
                keyId={displayedDrillInKeyId}
                variant="outline"
                size="md"
                pressable
              />
            </KbdGroup>
            <span>{translation.t('commandPalette.footer.openSubLevel')}</span>
          </div>
        )}
        {props.commandPalette.canGoBack && (
          <div className="flex items-center gap-x-2">
            <KbdGroup>
              <Kbd
                keyId={displayedBackKeyId}
                variant="outline"
                size="md"
                pressable
              />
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
}
