import {
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
  useMemo,
  useRef
} from 'react';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';
import { useTouchScreen } from '@/hooks/common/use-touch-screen';
import { useVerticalScrollHints } from '@/hooks/common/use-vertical-scroll-hints';
import { useVerticalStepScroll } from '@/hooks/common/use-vertical-step-scroll';
import { cn } from '@/utils/common/cn';

interface ScrollableListContainerProps {
  children: ReactNode;
  className?: string;
  containerRef?: RefObject<HTMLDivElement | null>;
  containerProps?: Omit<HTMLAttributes<HTMLDivElement>, 'ref' | 'className'> &
    Record<`data-${string}`, string>;
  topHint?: boolean;
}

export function ScrollableListContainer(props: ScrollableListContainerProps) {
  const { t } = useTranslation();
  const internalRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = props.containerRef ?? internalRef;
  const scrollHints = useVerticalScrollHints(scrollContainerRef);
  const stepScroll = useVerticalStepScroll(scrollContainerRef);
  const touchScreen = useTouchScreen();
  const { bindPress } = useMouseImmediatePress();
  const scrollUpPress = useMemo(() => {
    if (touchScreen.isPrimaryTouch) return null;

    return bindPress(() => stepScroll.scrollUp());
  }, [
    touchScreen.isPrimaryTouch,
    bindPress,
    stepScroll.scrollUp
  ]);
  const scrollDownPress = useMemo(() => {
    if (touchScreen.isPrimaryTouch) return null;

    return bindPress(() => stepScroll.scrollDown());
  }, [
    touchScreen.isPrimaryTouch,
    bindPress,
    stepScroll.scrollDown
  ]);
  const topHintEnabled = props.topHint !== false;
  const showTopHint =
    topHintEnabled && scrollHints.showTop && !stepScroll.hideTopHint;
  const showBottomHint = scrollHints.showBottom && !stepScroll.hideBottomHint;
  const topScrollHandlers = topHintEnabled ? scrollUpPress : null;

  return (
    <div className="relative flex-1 min-h-0">
      <div
        ref={scrollContainerRef}
        {...props.containerProps}
        className={cn(
          'h-full overflow-y-auto hide-scrollbar',
          props.className
        )}
      >
        {props.children}
      </div>
      {topHintEnabled ? (
        <button
          type="button"
          aria-label={t('common.scrollUp')}
          {...(topScrollHandlers ?? {})}
          className={cn(
            'absolute inset-x-0 top-0 z-10 flex h-8 items-start justify-center pt-0.5 transition-opacity duration-300',
            touchScreen.isPrimaryTouch
              ? 'pointer-events-none'
              : 'cursor-pointer',
            showTopHint
              ? !touchScreen.isPrimaryTouch && 'pointer-events-auto'
              : 'pointer-events-none opacity-0'
          )}
        >
          <CaretUpIcon
            className="size-4 text-text-secondary animate-scroll-hint-up"
            weight="bold"
          />
        </button>
      ) : null}
      <button
        type="button"
        aria-label={t('common.scrollDown')}
        {...(scrollDownPress ?? {})}
        className={cn(
          'absolute inset-x-0 bottom-0 z-10 flex h-8 items-end justify-center pb-0.5 transition-opacity duration-300',
          touchScreen.isPrimaryTouch
            ? 'pointer-events-none'
            : 'cursor-pointer',
          showBottomHint
            ? !touchScreen.isPrimaryTouch && 'pointer-events-auto'
            : 'pointer-events-none opacity-0'
        )}
      >
        <CaretDownIcon
          className="size-4 text-text-secondary animate-scroll-hint-down"
          weight="bold"
        />
      </button>
    </div>
  );
}
