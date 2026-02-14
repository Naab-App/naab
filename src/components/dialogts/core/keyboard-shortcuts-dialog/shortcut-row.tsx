import { Kbd, KbdGroup } from '@/components/ui/kbd';

interface ShortcutRowProps {
  shortcutRow: {
    label: string;
    keys: string[];
  };
}

const KEY_DISPLAY_MAP: Record<string, string> = {
  mod: 'Ctrl',
  ctrl: 'Ctrl',
  alt: 'Alt',
  enter: '↵',
  escape: 'Esc',
  backspace: '⌫',
  delete: 'Del',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  space: 'Space',
  tab: 'Tab'
};

function getKeyDisplay(key: string): string {
  const lowerKey = key.toLowerCase();

  return KEY_DISPLAY_MAP[lowerKey] ?? key.toUpperCase();
}

export function ShortcutRow(props: ShortcutRowProps) {
  const { shortcutRow } = props;

  return (
    <div className="flex items-center justify-between py-2.5 px-1">
      <span className="text-sm text-text-primary">{shortcutRow.label}</span>
      <KbdGroup>
        {shortcutRow.keys.map((key, index) => (
          <Kbd key={`${key}-${index}`} variant="outline" size="md">
            {getKeyDisplay(key)}
          </Kbd>
        ))}
      </KbdGroup>
    </div>
  );
}
