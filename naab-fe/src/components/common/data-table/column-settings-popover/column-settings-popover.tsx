import { useCallback, useRef } from 'react';
import { SlidersHorizontalIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ColumnSettingsContent } from './column-settings-content';
import { TruncateText } from '@/components/common/truncate-text';
import { useInDrawer } from '@/components/ui/drawer';
import { useDynamicPopoverTrigger } from '@/components/ui/dynamic-popover';
import { IconButton } from '@/components/ui/icon-button';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';
import { cn } from '@/utils/common/cn';

function ColumnSettingsPopoverHeader() {
  const { t } = useTranslation();
  const inDrawer = useInDrawer();

  if (inDrawer) {
    return null;
  }

  return (
    <div className="md:hidden px-4 py-3 border-b border-border-default">
      <TruncateText
        as="span"
        className="text-base font-semibold text-text-primary"
      >
        {t('common.dataTable.columnSettings')}
      </TruncateText>
    </div>
  );
}

interface ColumnSettingsPopoverProps {
  columnSettings: ColumnSettingsResultHook;
}

export function ColumnSettingsPopover(_props: ColumnSettingsPopoverProps) {
  const { t } = useTranslation();
  const {
    ref,
    isActive: isPanelOpen,
    toggle,
    triggerProps
  } = useDynamicPopoverTrigger('columns', 1);
  const pointerToggleRef = useRef(false);

  const handleOpenRequest = useCallback(() => {
    toggle();
  }, [toggle]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) {
        return;
      }

      pointerToggleRef.current = true;
      handleOpenRequest();
    },
    [handleOpenRequest]
  );

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (pointerToggleRef.current) {
        pointerToggleRef.current = false;

        return;
      }

      if (event.button === 0) {
        handleOpenRequest();
      }
    },
    [handleOpenRequest]
  );

  return (
    <div ref={ref as React.RefObject<HTMLDivElement>} className="inline-flex">
      <IconButton
        variant="outline"
        size="equal"
        className={cn(
          'relative max-md:px-3 transition-colors size-10',
          isPanelOpen && 'border-primary/40 bg-background-elevated'
        )}
        tooltip={t('common.dataTable.columnSettings')}
        icon={<SlidersHorizontalIcon className="size-4.5 shrink-0" />}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onKeyDown={(event) =>
          (event.key === 'Enter' || event.key === ' ') &&
          (event.preventDefault(), handleOpenRequest())
        }
        {...triggerProps}
      />
    </div>
  );
}

export function ColumnSettingsPopoverContent(
  props: ColumnSettingsPopoverProps
) {
  return (
    <>
      <ColumnSettingsPopoverHeader />
      <ColumnSettingsContent columnSettings={props.columnSettings} />
    </>
  );
}
