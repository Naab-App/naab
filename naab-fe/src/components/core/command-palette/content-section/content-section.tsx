import { Fragment, useCallback, useLayoutEffect, useRef } from 'react';
import {
  CaretLeftIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  Sparkle
} from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { ItemRow } from '@/components/core/command-palette/content-section/item-row';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import type { CommandPaletteHook } from '@/hooks/core/command-palette';
import { useAssistantStore } from '@/stores/ai-assistant/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';

interface ContentSectionProps {
  commandPalette: CommandPaletteHook;
}

const SCROLL_THRESHOLD = 50;

function getItemLabel(
  itemId: string,
  labelKey: string,
  t: (key: string) => string
): string {
  if (
    itemId.startsWith('patient.') ||
    itemId.startsWith('dentist.') ||
    itemId.startsWith('staff.') ||
    itemId.startsWith('invoice.') ||
    itemId.startsWith('reports.') ||
    itemId.startsWith('globalSearch.') ||
    itemId.startsWith('deepSearch.')
  ) {
    return labelKey;
  }

  return t(labelKey);
}

function BreadcrumbHeading(props: { segments: string[] }) {
  const direction = useDirection();
  const SeparatorIcon = direction === 'rtl' ? CaretLeftIcon : CaretRightIcon;

  return (
    <div className="flex min-w-0 items-center gap-1.5 overflow-hidden px-2 pt-2 pb-2 text-xs font-medium">
      {props.segments.map((segment, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <SeparatorIcon
              className="size-3 shrink-0 text-text-quaternary"
              weight="bold"
            />
          )}
          <TruncateText
            as="span"
            className={
              index === props.segments.length - 1
                ? 'text-text-secondary'
                : 'text-text-tertiary'
            }
          >
            {segment}
          </TruncateText>
        </Fragment>
      ))}
    </div>
  );
}

export function ContentSection(props: ContentSectionProps) {
  const translation = useTranslation();
  const { isMobile } = useBreakpoint();
  const listRef = useRef<HTMLDivElement>(null);
  const lastRestoredLocationRef = useRef<string | null>(null);

  const handleScroll = useCallback(() => {
    const element = listRef.current;
    if (!element) return;

    const { scrollTop, scrollHeight, clientHeight } = element;
    props.commandPalette.saveCurrentLevelScrollTop(scrollTop);
    const distanceToBottom = scrollHeight - scrollTop - clientHeight;

    if (
      distanceToBottom < SCROLL_THRESHOLD &&
      props.commandPalette.hasNextPage &&
      !props.commandPalette.isFetchingNextPage
    ) {
      props.commandPalette.fetchNextPage();
    }
  }, [props.commandPalette]);

  useLayoutEffect(() => {
    const restoreScrollTop = () => {
      const element = listRef.current;
      if (!element) return;

      element.scrollTop = props.commandPalette.listScrollTop;
      lastRestoredLocationRef.current =
        props.commandPalette.listScrollRestorationKey;
    };

    const element = listRef.current;
    if (!element) return;

    if (
      lastRestoredLocationRef.current ===
        props.commandPalette.listScrollRestorationKey &&
      Math.abs(element.scrollTop - props.commandPalette.listScrollTop) < 1
    ) {
      return;
    }

    restoreScrollTop();
    const animationFrameId = window.requestAnimationFrame(restoreScrollTop);

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [
    props.commandPalette.hasResults,
    props.commandPalette.listScrollRestorationKey,
    props.commandPalette.listScrollTop
  ]);

  const shouldShowLoadingState =
    !props.commandPalette.hasResults &&
    props.commandPalette.isResolvingVisibleResults;
  const shouldShowEmptyState =
    !props.commandPalette.hasResults && !shouldShowLoadingState;
  const shouldShowCenteredState =
    shouldShowLoadingState || shouldShowEmptyState;

  return (
    <Command.List
      ref={listRef}
      onScroll={handleScroll}
      className={cn(
        'min-h-0 flex-1 px-3',
        shouldShowCenteredState
          ? [
              'flex min-h-0 flex-col overflow-hidden py-0',
              '[&>div]:flex [&>div]:min-h-0 [&>div]:flex-1 [&>div]:flex-col [&>div]:items-center [&>div]:justify-center'
            ]
          : 'overflow-y-auto py-2'
      )}
    >
      {props.commandPalette.hasResults &&
        props.commandPalette.groups.map((group) => (
          <Command.Group
            key={group.id}
            heading={
              props.commandPalette.breadcrumb ? (
                <BreadcrumbHeading segments={props.commandPalette.breadcrumb} />
              ) : (
                <div className="px-2 pt-2 pb-2 text-xs font-medium text-text-tertiary">
                  {translation.t(group.labelKey)}
                </div>
              )
            }
            className="flex flex-col"
          >
            {group.items.map((item) => {
              const itemId = item.id;
              const itemLabel = getItemLabel(itemId, item.labelKey, (key) =>
                translation.t(key)
              );

              return (
                <ItemRow
                  key={itemId}
                  itemRow={{
                    item,
                    label: itemLabel,
                    onSelect: () => props.commandPalette.onSelectItem(item),
                    onPointerMove: isMobile
                      ? undefined
                      : () => props.commandPalette.setSelectedId(itemId)
                  }}
                />
              );
            })}
          </Command.Group>
        ))}
      {shouldShowLoadingState && (
        <div
          role="status"
          className="flex w-full flex-col items-center py-6"
          {...{ 'cmdk-empty': '' }}
        >
          <LoadingSpinner size="sm" color="primary" removePadding />
          <span className="sr-only">
            {translation.t('common.tooltips.loading')}
          </span>
        </div>
      )}
      {shouldShowEmptyState && (
        <div
          role="presentation"
          className="flex w-full flex-col items-center py-6"
          {...{ 'cmdk-empty': '' }}
        >
          <Empty className="flex-none!">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MagnifyingGlassIcon className="size-5" />
              </EmptyMedia>
              <EmptyTitle>{translation.t('commandPalette.empty')}</EmptyTitle>
              <EmptyDescription>
                {translation.t('commandPalette.emptyDescription')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
          {props.commandPalette.query.trim().length > 0 && (
            <AskAiAction query={props.commandPalette.query} />
          )}
        </div>
      )}
    </Command.List>
  );
}

function AskAiAction(props: { query: string }) {
  const { t } = useTranslation();
  const openAssistant = useAssistantStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const handleClick = () => {
    closeFn('commandPalette');
    openAssistant({ mode: 'mini', query: props.query });
  };

  return (
    <Button
      type="button"
      variant="primary"
      size="sm"
      className="mt-3"
      prefixIcon={Sparkle}
      onClick={handleClick}
    >
      {t('ai.commandPalette.askAi', {
        defaultValue: 'Ask Naab AI: "{{query}}"',
        query: props.query
      })}
    </Button>
  );
}
