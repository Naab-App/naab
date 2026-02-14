import { useState } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import {
  ANIMATION,
  VISIBLE_ITEM_COUNT_COLLAPSED,
  getCollapsedListHeight
} from '@/components/pages/_app/dashboard/popular-treatments-section/treatment-list/constants';
import { ExpandCollapseButton } from '@/components/pages/_app/dashboard/popular-treatments-section/treatment-list/expand-collapse-button';
import { TreatmentListItem } from '@/components/pages/_app/dashboard/popular-treatments-section/treatment-list/treatment-list-item';
import type { TreatmentItem } from '@/hooks/pages/_app/dashboard/popular-treatments-section';

interface TreatmentListProps {
  treatments: TreatmentItem[];
}

export function TreatmentList(props: TreatmentListProps) {
  const { t } = useTranslation();
  const usedLabel = t('dashboard.popularTreatments.used');
  const [isExpanded, setIsExpanded] = useState(false);

  if (props.treatments.length === 0) return null;

  const hasExpandableItems =
    props.treatments.length > VISIBLE_ITEM_COUNT_COLLAPSED;
  const listHeight =
    hasExpandableItems && !isExpanded ? getCollapsedListHeight() : 'auto';

  return (
    <div className="rounded-lg overflow-hidden">
      <motion.div
        className="flex flex-col gap-y-1.5 overflow-hidden"
        initial={false}
        animate={{ height: listHeight }}
        transition={{
          duration: ANIMATION.duration.expand,
          ease: ANIMATION.ease
        }}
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
      {hasExpandableItems && (
        <ExpandCollapseButton
          isExpanded={isExpanded}
          onToggle={() => setIsExpanded((prev) => !prev)}
        />
      )}
    </div>
  );
}
