import { CaretDownIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import type { TreatmentItem } from '@/hooks/pages/_app/dashboard/popular-treatments-section';
import { getContrastForeground } from '@/utils/common/apply-preferences';

const COLLAPSED_COUNT = 4;
const ITEM_HEIGHT = 42;
const ITEM_GAP = 6;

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
  const contentRef = useRef<HTMLDivElement>(null);

  if (props.treatments.length === 0) return null;

  const hasMore = props.treatments.length > COLLAPSED_COUNT;
  const collapsedHeight =
    COLLAPSED_COUNT * ITEM_HEIGHT + (COLLAPSED_COUNT - 1) * ITEM_GAP;

  return (
    <div className="relative">
      <motion.div
        className="flex flex-col gap-y-1.5 overflow-hidden"
        initial={false}
        animate={{
          height: !hasMore || isExpanded
            ? 'auto'
            : collapsedHeight,
        }}
        transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
      >
        <div ref={contentRef} className="flex flex-col gap-y-1.5">
          {props.treatments.map((treatment) => (
            <TreatmentListItem
              key={treatment.title}
              treatment={treatment}
              usedLabel={usedLabel}
            />
          ))}
        </div>
      </motion.div>

      <AnimatePresence>
        {hasMore && !isExpanded && (
          <motion.button
            type="button"
            className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-x-1.5 bg-linear-to-t from-card from-40% to-transparent pt-10 pb-1 text-xs font-medium text-text-tertiary cursor-pointer"
            onClick={() => setIsExpanded(true)}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          >
            {t('dashboard.popularTreatments.showMore')}
            <CaretDownIcon weight="bold" className="size-3" />
          </motion.button>
        )}
      </AnimatePresence>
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
            color: getContrastForeground(props.treatment.color),
          }}
        >
          {props.treatment.percentage}%
        </span>
      </div>
    </div>
  );
}
