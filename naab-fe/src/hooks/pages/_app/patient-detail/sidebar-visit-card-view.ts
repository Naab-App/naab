import { useCallback, useMemo, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  NESTED_VISIT_BODY_STYLE,
  SELECTED_STANDALONE_BORDER_COLOR,
  STANDALONE_VISIT_BODY_STYLE,
  VISIT_BODY_STATIC_STYLE
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-card-styles';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';

interface UseSidebarVisitCardViewOptions {
  variant?: 'standalone' | 'nested';
  useVisits?: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onAddVisit?: () => void;
  reserveAddVisitSlot?: boolean;
  canViewInvoice?: boolean;
}

function canHandleVisitCardImmediatePress(event: PointerEvent<Element>) {
  const interactive =
    event.target instanceof Element
      ? event.target.closest('button, a[href], input, select, textarea')
      : null;

  return !interactive || !event.currentTarget.contains(interactive);
}

export function useSidebarVisitCardView(
  options: UseSidebarVisitCardViewOptions
) {
  const { i18n } = useTranslation();
  const variant = options.variant ?? 'standalone';
  const showVisits = options.useVisits ?? true;
  const isNested = variant === 'nested';
  const layoutEnabled = !isNested;
  const showVisitHeader = isNested || showVisits;
  const showAddVisitButton = layoutEnabled && !!options.onAddVisit;
  const showAddVisitSlot =
    layoutEnabled && (showAddVisitButton || options.reserveAddVisitSlot);
  const showFooter = layoutEnabled;
  const canViewInvoice = options.canViewInvoice ?? true;
  const cardDir = i18n.dir() as 'rtl' | 'ltr';
  const visitBodyStyle = isNested
    ? NESTED_VISIT_BODY_STYLE
    : {
        ...VISIT_BODY_STATIC_STYLE,
        ...STANDALONE_VISIT_BODY_STYLE
      };
  const { bindPress } = useMouseImmediatePress();
  const canHandlePress = useCallback(canHandleVisitCardImmediatePress, []);
  const selectPress = useMemo(
    () => bindPress(() => options.onSelect(), canHandlePress),
    [bindPress, options.onSelect, canHandlePress]
  );
  const outerShellStyle =
    variant === 'standalone'
      ? {
          borderWidth: 1,
          borderColor: options.isSelected
            ? SELECTED_STANDALONE_BORDER_COLOR
            : 'var(--border-default)'
        }
      : undefined;

  return {
    cardDir,
    variant,
    isNested,
    layoutEnabled,
    showVisitHeader,
    showAddVisitButton,
    showAddVisitSlot,
    showFooter,
    canViewInvoice,
    visitBodyStyle,
    outerShellStyle,
    selectPress
  };
}
