import type { CSSProperties, PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import {
  WAITLIST_DASHBOARD_MOCKUP_AR_SRC,
  WAITLIST_DASHBOARD_MOCKUP_EN_SRC,
  WAITLIST_SCREEN_MOCK_ASPECT_RATIO
} from '@/constants/pages/waitlist-mock-assets';
import { useDirection } from '@/hooks/common/direction';
import { cn } from '@/utils/common/cn';

/**
 * Mock frame: width ÷ height = 152910053 / 100000000 (matches waitlist mock layout).
 * Width is `min(100% | vw, rem, calc(dvh * aspect))` so height shrinks with viewport.
 * On `xl`, width uses viewport (`~55vw`) capped by column + height; column uses `overflow-hidden`
 * (no nested scroll).
 * Centered in the column; small translate toward the outer (viewport) edge for peek — LTR uses
 * positive `translate-x`, RTL mirrors.
 */
export { WAITLIST_SCREEN_MOCK_ASPECT_RATIO } from '@/constants/pages/waitlist-mock-assets';

const mockFrameStyle = {
  aspectRatio: WAITLIST_SCREEN_MOCK_ASPECT_RATIO
} satisfies CSSProperties;

export type WaitlistScreenMockProps = PropsWithChildren<{
  className?: string;
}>;

export function WaitlistScreenMock(props: WaitlistScreenMockProps) {
  const { t, i18n } = useTranslation();
  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const mockupSrc = i18n.language.startsWith('ar')
    ? WAITLIST_DASHBOARD_MOCKUP_AR_SRC
    : WAITLIST_DASHBOARD_MOCKUP_EN_SRC;

  return (
    <div
      className={cn(
        'relative flex h-full min-h-0 flex-1 flex-col overflow-hidden px-6 py-6 xl:px-0 xl:py-4 xl:ps-8 xl:pe-0 2xl:ps-12 2xl:pe-1',
        props.className
      )}
    >
      <div className="pointer-events-none z-10 flex min-h-0 w-full flex-1 flex-col items-center justify-center px-2 py-4 xl:px-2 xl:pe-4">
        <div
          style={mockFrameStyle}
          className={cn(
            'pointer-events-auto flex h-auto w-[min(100%,140vw,84rem,calc(86dvh_*_152910053_/100000000))] shrink-0 select-none flex-col overflow-hidden',
            'xl:w-[min(55vw,150rem,calc(86dvh_*_152910053_/100000000))]',
            isRtl ? '-translate-x-[18%]' : 'translate-x-[18%]',
            'rounded-[1.375rem] border-[8px] border-text-primary bg-background-base',
            'shadow-[0_36px_80px_-20px_rgba(10,10,10,0.28)] dark:shadow-[0_36px_80px_-20px_rgba(0,0,0,0.5)]'
          )}
        >
          <div
            className={cn(
              'flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background-surface',
              props.children ? 'p-2 sm:p-3 md:p-4' : 'p-0'
            )}
          >
            {props.children ?? (
              <img
                src={mockupSrc}
                alt={t('waitlist.mockupImageAlt')}
                draggable={false}
                className="h-full w-full min-h-0 flex-1 object-contain object-center [-webkit-user-drag:none] [-webkit-touch-callout:none]"
                decoding="sync"
                fetchPriority="high"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
