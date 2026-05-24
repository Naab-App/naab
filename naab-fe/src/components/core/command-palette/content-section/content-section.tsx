import { Fragment, useCallback, useLayoutEffect, useRef } from 'react';
import {
  CaretLeftIcon,
  CaretRightIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { ItemRow } from '@/components/core/command-palette/content-section/item-row';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useDirection } from '@/hooks/common/direction';
import type { CommandPaletteHook } from '@/hooks/core/command-palette';
import { cn } from '@/utils/common/cn';

interface ContentSectionProps {
  commandPalette: CommandPaletteHook;
}

const SCROLL_THRESHOLD = 50;
const PRETRANSLATED_ITEM_ID =
  /^(?:patient|staff|invoice|reports|globalSearch|deepSearch)\./;

function resolveItemLabel(
  itemId: string,
  labelKey: string,
  t: (key: string) => string
): string {
  return PRETRANSLATED_ITEM_ID.test(itemId) ? labelKey : t(labelKey);
}

function BreadcrumbHeading(props: { segments: string[] }) {
  const direction = useDirection();
  const SeparatorIcon = direction === 'rtl' ? CaretLeftIcon : CaretRightIcon;
  const lastIndex = props.segments.length - 1;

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
              index === lastIndex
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
  const listRef = useRef<HTMLDivElement>(null);
  const lastRestoredScrollKeyRef = useRef<string | null>(null);

  const handleScroll = useCallback(() => {
    const element = listRef.current;
    if (!element) return;

    props.commandPalette.saveCurrentLevelScrollTop(element.scrollTop);
    const distanceToBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight;

    if (
      distanceToBottom < SCROLL_THRESHOLD &&
      props.commandPalette.hasNextPage &&
      !props.commandPalette.isFetchingNextPage
    ) {
      props.commandPalette.fetchNextPage();
    }
  }, [props.commandPalette]);

  useLayoutEffect(() => {
    const element = listRef.current;
    if (!element) return;

    const scrollKey = props.commandPalette.listScrollRestorationKey;
    const scrollTop = props.commandPalette.listScrollTop;

    if (
      lastRestoredScrollKeyRef.current === scrollKey &&
      Math.abs(element.scrollTop - scrollTop) < 1
    ) {
      return;
    }

    const applyScrollTop = () => {
      const listElement = listRef.current;
      if (!listElement) return;

      listElement.scrollTop = scrollTop;
      lastRestoredScrollKeyRef.current = scrollKey;
    };

    applyScrollTop();
    const frameId = requestAnimationFrame(applyScrollTop);

    return () => cancelAnimationFrame(frameId);
  }, [
    props.commandPalette.hasResults,
    props.commandPalette.listScrollRestorationKey,
    props.commandPalette.listScrollTop
  ]);

  const isListEmpty = !props.commandPalette.hasResults;
  const isListLoading =
    isListEmpty && props.commandPalette.isResolvingVisibleResults;

  return (
    <Command.List
      ref={listRef}
      onScroll={handleScroll}
      className={cn(
        'min-h-0 flex-1 px-3',
        isListEmpty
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
                <BreadcrumbHeading
                  segments={props.commandPalette.breadcrumb}
                />
              ) : (
                <div className="px-2 pt-2 pb-2 text-xs font-medium text-text-tertiary">
                  {translation.t(group.labelKey)}
                </div>
              )
            }
            className="flex flex-col"
          >
            {group.items.map((item) => (
              <ItemRow
                key={item.id}
                itemRow={{
                  item,
                  label: resolveItemLabel(item.id, item.labelKey, (key) =>
                    translation.t(key)
                  ),
                  onIntent: () =>
                    props.commandPalette.onItemIntent(item.id),
                  onSelect: () => props.commandPalette.onSelectItem(item)
                }}
              />
            ))}
          </Command.Group>
        ))}
      {isListEmpty && (
        <div
          className="flex w-full flex-col items-center py-6"
          {...{ 'cmdk-empty': '' }}
        >
          {isListLoading ? (
            <LoadingSpinner size="sm" color="primary" removePadding />
          ) : (
            <Empty className="!flex-none">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MagnifyingGlassIcon className="size-5" />
                </EmptyMedia>
                <EmptyTitle>
                  {translation.t('commandPalette.empty')}
                </EmptyTitle>
                <EmptyDescription>
                  {translation.t('commandPalette.emptyDescription')}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      )}
    </Command.List>
  );
}
