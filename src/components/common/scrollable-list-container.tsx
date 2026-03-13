import { type HTMLAttributes, type ReactNode, type RefObject, useRef } from 'react';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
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
}

export function ScrollableListContainer(props: ScrollableListContainerProps) {
  const { t } = useTranslation();
  const internalRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = props.containerRef ?? internalRef;
  const scrollHints = useVerticalScrollHints(scrollContainerRef);
  const stepScroll = useVerticalStepScroll(scrollContainerRef);
  const touchScreen = useTouchScreen();
  const showTopHint = scrollHints.showTop && !stepScroll.hideTopHint;
  const showBottomHint = scrollHints.showBottom && !stepScroll.hideBottomHint;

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
      <button
        type="button"
        aria-label={t('common.scrollUp')}
        onClick={
          touchScreen.isPrimaryTouch ? undefined : stepScroll.scrollUp
        }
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
      <button
        type="button"
        aria-label={t('common.scrollDown')}
        onClick={
          touchScreen.isPrimaryTouch ? undefined : stepScroll.scrollDown
        }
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
