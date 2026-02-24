import { memo, useCallback, useEffect, useRef } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { useTranslation } from 'react-i18next';
import { ItemRow } from '@/components/core/command-palette/content-section/item-row';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';

interface ContentSectionProps {
  groups: CommandPaletteGroup[];
  hasResults: boolean;
  isFetchingVisibleResults: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  query: string;
  onSelectItem: (item: CommandPaletteItem) => void;
  setSelectedId: (id: string | undefined) => void;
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

export const ContentSection = memo(function ContentSection(
  props: ContentSectionProps
) {
  const {
    groups,
    hasResults,
    isFetchingVisibleResults,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    query,
    onSelectItem,
    setSelectedId
  } = props;

  const translation = useTranslation();
  const { isMobile } = useBreakpoint();
  const listRef = useRef<HTMLDivElement>(null);
  const hadVisibleEmptyStateRef = useRef(false);

  const onSelectItemRef = useRef(onSelectItem);
  onSelectItemRef.current = onSelectItem;

  const stableOnSelectItem = useCallback(
    (item: CommandPaletteItem) => onSelectItemRef.current(item),
    []
  );

  const selectionHandler = isMobile ? undefined : setSelectedId;

  const handleScroll = useCallback(() => {
    const element = listRef.current;
    if (!element) return;

    const { scrollTop, scrollHeight, clientHeight } = element;
    const distanceToBottom = scrollHeight - scrollTop - clientHeight;

    if (
      distanceToBottom < SCROLL_THRESHOLD &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const shouldShowEmptyState =
    !hasResults &&
    (!isFetchingVisibleResults ||
      (query.trim().length > 0 && hadVisibleEmptyStateRef.current));

  useEffect(() => {
    if (shouldShowEmptyState) {
      hadVisibleEmptyStateRef.current = true;

      return;
    }
    if (hasResults) {
      hadVisibleEmptyStateRef.current = false;
    }
  }, [hasResults, shouldShowEmptyState]);

  return (
    <Command.List
      ref={listRef}
      onScroll={handleScroll}
      className={cn(
        'min-h-0 flex-1 overflow-y-auto px-3',
        shouldShowEmptyState ? 'py-0' : 'py-2'
      )}
    >
      {hasResults &&
        groups.map((group) => (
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
                label={getItemLabel(item.id, item.labelKey, translation.t)}
                onSelectItem={stableOnSelectItem}
                setSelectedId={selectionHandler}
              />
            ))}
          </Command.Group>
        ))}
      {shouldShowEmptyState && (
        <Command.Empty className="flex h-full min-h-full items-center justify-center">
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
});
