import { type ReactNode, type RefObject, useRef } from 'react';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { useVerticalScrollHints } from '@/hooks/common/vertical-scroll-hints';
import { useVerticalStepScroll } from '@/hooks/common/vertical-step-scroll';
import { cn } from '@/utils/common/cn';

interface ScrollableListContainerProps {
  children: ReactNode;
  className?: string;
  containerRef?: RefObject<HTMLDivElement | null>;
  topHint?: boolean;
}

function scrollHintButtonClass(
  isTouch: boolean,
  visible: boolean,
  edgeClassName: string
) {
  return cn(
    'absolute inset-x-0 z-10 flex h-8 justify-center transition-opacity duration-300',
    edgeClassName,
    isTouch ? 'pointer-events-none' : 'cursor-pointer',
    visible
      ? !isTouch && 'pointer-events-auto'
      : 'pointer-events-none opacity-0'
  );
}

export function ScrollableListContainer(props: ScrollableListContainerProps) {
  const internalRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = props.containerRef ?? internalRef;
  const scrollHints = useVerticalScrollHints(scrollContainerRef);
  const stepScroll = useVerticalStepScroll(scrollContainerRef);
  const isTouch = useTouchScreen().isPrimaryTouch;
  const { bindPress } = useMouseImmediatePress();
  const topHintEnabled = props.topHint ?? true;
  const scrollPress = isTouch ? undefined : bindPress;
  const showTopHint =
    topHintEnabled && scrollHints.showTop && !stepScroll.hideTopHint;
  const showBottomHint = scrollHints.showBottom && !stepScroll.hideBottomHint;

  return (
    <div className="relative flex-1 min-h-0">
      <div
        ref={scrollContainerRef}
        className={cn('h-full overflow-y-auto hide-scrollbar', props.className)}
      >
        {props.children}
      </div>
      {topHintEnabled ? (
        <button
          type="button"
          {...(scrollPress?.(stepScroll.scrollUp) ?? {})}
          className={scrollHintButtonClass(
            isTouch,
            showTopHint,
            'top-0 items-start pt-0.5'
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
        {...(scrollPress?.(stepScroll.scrollDown) ?? {})}
        className={scrollHintButtonClass(
          isTouch,
          showBottomHint,
          'bottom-0 items-end pb-0.5'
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
