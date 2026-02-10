import { useCallback, useEffect, useRef } from 'react';

import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { useTranslation } from 'react-i18next';

import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type { CommandPaletteHook } from '@/hooks/core/command-palette';

import { ItemRow } from './item-row';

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
    itemId.startsWith('globalSearch.') ||
    itemId.startsWith('deepSearch.')
  ) {
    return labelKey;
  }
  return t(labelKey);
}

export function ContentSection(props: ContentSectionProps) {
  const translation = useTranslation();
  const listRef = useRef<HTMLDivElement>(null);
  const hadVisibleEmptyStateRef = useRef(false);

  const handleScroll = useCallback(() => {
    const element = listRef.current;
    if (!element) return;

    const { scrollTop, scrollHeight, clientHeight } = element;
    const distanceToBottom = scrollHeight - scrollTop - clientHeight;

    if (
      distanceToBottom < SCROLL_THRESHOLD &&
      props.commandPalette.hasNextPage &&
      !props.commandPalette.isFetchingNextPage
    ) {
      props.commandPalette.fetchNextPage();
    }
  }, [props.commandPalette]);

  const shouldShowEmptyState =
    !props.commandPalette.hasResults &&
    (!props.commandPalette.isFetchingVisibleResults ||
      (props.commandPalette.query.trim().length > 0 &&
        hadVisibleEmptyStateRef.current));

  useEffect(() => {
    if (shouldShowEmptyState) {
      hadVisibleEmptyStateRef.current = true;
      return;
    }
    if (props.commandPalette.hasResults) {
      hadVisibleEmptyStateRef.current = false;
    }
  }, [props.commandPalette.hasResults, shouldShowEmptyState]);

  return (
    <Command.List
      ref={listRef}
      onScroll={handleScroll}
      className="overflow-y-auto py-2 px-3 h-[42vh]"
      style={{ maxHeight: '507px' }}
    >
      {props.commandPalette.hasResults &&
        props.commandPalette.groups.map((group) => (
          <Command.Group
            key={group.id}
            heading={
              <div className="px-2 pt-2 pb-2 text-xs font-medium text-text-tertiary">
                {translation.t(group.labelKey)}
              </div>
            }
            className="flex flex-col"
          >
            {group.items.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                label={getItemLabel(item.id, item.labelKey, (key) =>
                  translation.t(key)
                )}
                onSelect={() => props.commandPalette.onSelectItem(item)}
                onPointerMove={() =>
                  props.commandPalette.setSelectedId(item.id)
                }
              />
            ))}
          </Command.Group>
        ))}
      {shouldShowEmptyState && (
          <Command.Empty className="h-full flex flex-col items-center justify-center">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MagnifyingGlassIcon className="size-5" />
                </EmptyMedia>
                <EmptyTitle>{translation.t('commandPalette.empty')}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          </Command.Empty>
        )}
    </Command.List>
  );
}
