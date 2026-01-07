import { Command } from 'cmdk';
import { useTranslation } from 'react-i18next';

import { ItemRow } from './item-row';
import type { CommandPaletteHook } from '@/hooks/core/command-palette';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { MagnifyingGlassIcon, SpinnerIcon } from '@phosphor-icons/react';

interface ContentSectionProps {
  commandPalette: CommandPaletteHook;
}

function getItemLabel(itemId: string, labelKey: string, t: (key: string) => string): string {
  if (itemId.startsWith('patient.') || itemId.startsWith('dentist.')) {
    return labelKey;
  }
  return t(labelKey);
}

export function ContentSection(props: ContentSectionProps) {
  const translation = useTranslation();

  const emptyMessage = props.commandPalette.isFetching
    ? translation.t('commandPalette.loading')
    : translation.t('commandPalette.empty');

  return (
    <Command.List className="h-full overflow-y-auto hide-scrollbar py-2 px-3">
      {!props.commandPalette.hasResults && (
        <Command.Empty className="h-full flex flex-col items-center justify-center">
          <Empty className="border-0 p-0 h-auto">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="mx-auto">
                {props.commandPalette.isFetching ? (
                  <SpinnerIcon className="size-5 animate-spin" />
                ) : (
                  <MagnifyingGlassIcon className="size-5" />
                )}
              </EmptyMedia>
              <EmptyTitle>{emptyMessage}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        </Command.Empty>
      )}
      {props.commandPalette.groups.map((group) => (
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
              label={getItemLabel(item.id, item.labelKey, (key) => translation.t(key as never))}
              onSelect={() => props.commandPalette.onSelectItem(item)}
            />
          ))}
        </Command.Group>
      ))}
    </Command.List>
  );
}
