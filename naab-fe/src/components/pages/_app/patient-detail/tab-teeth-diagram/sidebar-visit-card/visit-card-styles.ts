import { cn } from '@/utils/common/cn';

export const visitCardChipClass =
  'flex min-h-0 items-center border-0 bg-visit-card-chip-fill px-2 py-2.5 shadow-none rounded-xl';

export const visitCardTallChipClass =
  'flex min-h-0 items-center border-0 bg-visit-card-chip-fill px-2 py-3 shadow-none rounded-xl';

export const visitCardChipStaticContentClass =
  'pointer-events-none min-w-0 w-full gap-1 text-start text-sm leading-4 text-text-primary';

export const visitCardChipStaticClass = cn(
  visitCardChipClass,
  visitCardChipStaticContentClass
);

export const visitCardDateTextClass =
  "min-w-0 flex-1 whitespace-normal text-start font-['Tajawal',sans-serif] text-base font-normal leading-6 text-text-primary [leading-trim:both] [text-edge:cap]";

export const visitCardPickerFullRowContentClass =
  'w-[calc(var(--radix-popover-trigger-width)*2+1.5rem)] max-w-[calc(var(--radix-popover-trigger-width)*2+1.5rem)]';

export const sidebarVisitCardRootClass =
  'group relative w-full rounded-2xl border-solid bg-background-base text-start shadow-none';

export const VISIT_BODY_STATIC_STYLE = {
  borderStyle: 'solid',
  borderColor: 'var(--border-default)'
} as const;

export const STANDALONE_VISIT_BODY_STYLE = {
  borderWidth: 0,
  paddingInline: 16,
  paddingTop: 16,
  paddingBottom: 0
} as const;

export const NESTED_VISIT_BODY_STYLE = {
  paddingInline: 10,
  paddingTop: 10,
  paddingBottom: 10
} as const;

export const SELECTED_STANDALONE_BORDER_COLOR =
  'color-mix(in srgb, var(--primary) 75%, var(--border-default))';
