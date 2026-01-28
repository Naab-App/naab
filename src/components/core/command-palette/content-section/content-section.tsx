import { useCallback, useRef } from 'react';

import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { useTranslation } from 'react-i18next';

import { ItemRow } from './item-row';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type { CommandPaletteHook } from '@/hooks/core/command-palette';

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

  return (
    <Command.List
      ref={listRef}
      onScroll={handleScroll}
      className="overflow-y-auto py-2 px-3"
      style={{ maxHeight: '507px' }}
    >
      {props.commandPalette.hasResults &&
        props.commandPalette.groups.map((group) => (
          <Command.Group
            key={group.id}
            heading={
              <div className="px-2 pt-2 pb-2 text-xs font-medium text-text-tertiary">
                {translation.t(group.labelKey as never)}
              </div>
            }
            className="flex flex-col"
          >
            {group.items.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                label={getItemLabel(item.id, item.labelKey, (key) =>
                  translation.t(key as never)
                )}
                onSelect={() => props.commandPalette.onSelectItem(item)}
                onPointerMove={() =>
                  props.commandPalette.setSelectedId(item.id)
                }
              />
            ))}
          </Command.Group>
        ))}
      {!props.commandPalette.hasResults && !props.commandPalette.isFetching && (
        <Command.Empty className="h-full flex flex-col items-center justify-center">
          <Empty className="border-0 p-0 h-auto">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="mx-auto">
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
