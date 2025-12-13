import { Command } from 'cmdk';
import { useTranslation } from 'react-i18next';

import { ItemRow } from './item-row';
import type { CommandPaletteHook } from '@/hooks/core/command-palette';

interface ContentSectionProps {
  commandPalette: CommandPaletteHook;
}

export function ContentSection(props: ContentSectionProps) {
  const translation = useTranslation();

  return (
    <Command.List className="h-full overflow-y-auto hide-scrollbar py-2 px-3">
      {!props.commandPalette.hasResults && (
        <Command.Empty className="py-14 text-center text-sm text-text-tertiary">
          {translation.t('commandPalette.empty')}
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
              label={translation.t(item.labelKey as never)}
              onSelect={() => props.commandPalette.onSelectItem(item)}
            />
          ))}
        </Command.Group>
      ))}
    </Command.List>
  );
}
