import { useState } from 'react';

import { CaretDownIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import type { TreatmentItem } from '@/hooks/pages/_app/dashboard';
import { getContrastForeground } from '@/utils/common/apply-preferences';

const COLLAPSED_COUNT = 4;
const ITEM_HEIGHT = 44;
const ITEM_GAP = 6;
const BUTTON_COLLAPSED_OVERLAP = -60;
const BUTTON_COLLAPSED_PADDING_TOP = 40;
const BUTTON_EXPANDED_GAP = 6;
const BUTTON_EXPANDED_PADDING_TOP = 4;

interface TreatmentListProps {
  treatments: TreatmentItem[];
}

interface TreatmentListItemProps {
  treatment: TreatmentItem;
  usedLabel: string;
}

export function TreatmentList(props: TreatmentListProps) {
  const { t } = useTranslation();
  const usedLabel = t('dashboard.popularTreatments.used');
  const [isExpanded, setIsExpanded] = useState(false);

  if (props.treatments.length === 0) return null;

  const hasMore = props.treatments.length > COLLAPSED_COUNT;
  const collapsedHeight =
    COLLAPSED_COUNT * ITEM_HEIGHT + (COLLAPSED_COUNT - 1) * ITEM_GAP;

  return (
    <div className='rounded-lg overflow-hidden'>
      <motion.div
        className="flex flex-col gap-y-1.5 overflow-hidden"
        initial={false}
        animate={{
          height: !hasMore || isExpanded ? 'auto' : collapsedHeight
        }}
        transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="flex flex-col gap-y-1.5">
          {props.treatments.map((treatment) => (
            <TreatmentListItem
              key={treatment.title}
              treatment={treatment}
              usedLabel={usedLabel}
            />
          ))}
        </div>
      </motion.div>
      {hasMore && (
        <motion.button
          type="button"
          className="relative z-10 flex w-full items-center justify-center gap-x-1.5 pb-1 text-xs font-medium text-text-tertiary cursor-pointer"
          onClick={() => setIsExpanded((prev) => !prev)}
          initial={false}
          animate={{
            marginTop: isExpanded
              ? BUTTON_EXPANDED_GAP
              : BUTTON_COLLAPSED_OVERLAP,
            paddingTop: isExpanded
              ? BUTTON_EXPANDED_PADDING_TOP
              : BUTTON_COLLAPSED_PADDING_TOP
          }}
          transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
        >
          <motion.div
            className="pointer-events-none absolute inset-0 bg-linear-to-t from-card from-40% to-transparent"
            initial={false}
            animate={{ opacity: isExpanded ? 0 : 1 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={isExpanded ? 'less' : 'more'}
              className="relative"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {isExpanded
                ? t('dashboard.popularTreatments.showLess')
                : t('dashboard.popularTreatments.showMore')}
            </motion.span>
          </AnimatePresence>
          <motion.span
            className="relative flex items-center"
            initial={false}
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          >
            <CaretDownIcon weight="bold" className="size-3" />
          </motion.span>
        </motion.button>
      )}
    </div>
  );
}

function TreatmentListItem(props: TreatmentListItemProps) {
  return (
    <div className="flex items-center justify-between gap-x-3 rounded-lg bg-background-surface px-3 py-2.5">
      <div className="flex items-center gap-x-2.5 min-w-0 flex-1">
        <div
          className="size-2.5 shrink-0 rounded-sm"
          style={{ backgroundColor: props.treatment.color }}
        />
        <TruncateText className="text-text-primary text-sm font-medium">
          {props.treatment.title}
        </TruncateText>
      </div>
      <div className="flex items-center gap-x-3 shrink-0">
        <span className="text-text-tertiary text-xs tabular-nums">
          {props.treatment.count} {props.usedLabel}
        </span>
        <span
          className="inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums min-w-10"
          style={{
            backgroundColor: props.treatment.color,
            color: getContrastForeground(props.treatment.color)
          }}
        >
          {props.treatment.percentage}%
        </span>
      </div>
    </div>
  );
}
