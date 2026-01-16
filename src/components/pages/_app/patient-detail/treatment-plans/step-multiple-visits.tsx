import { useCallback, useContext, useEffect, useRef, useState } from 'react';

import { CalendarBlankIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { VisitCard } from './visit-card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { DialogStackContext } from '@/components/vendor/kibo-ui/dialog-stack';
import type { UseAddTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';

interface StepMultipleVisitsProps {
  form: UseAddTreatmentPlanDialogHook['form'];
  visits: UseAddTreatmentPlanDialogHook['visits'];
  onRemoveVisit: (index: number) => void;
  onMoveVisit: (fromIndex: number, toIndex: number) => void;
  onOpenTeethDialog: (visitIndex: number) => void;
  dentists: UseAddTreatmentPlanDialogHook['dentists'];
  defaultDentistId: string;
  isDentistRole?: boolean;
}

const STEP_INDEX = 1;

export function StepMultipleVisits(props: StepMultipleVisitsProps) {
  const { t } = useTranslation();
  const visits = props.visits;
  const form = props.form;
  const onMoveVisit = props.onMoveVisit;
  const onRemoveVisit = props.onRemoveVisit;
  const onOpenTeethDialog = props.onOpenTeethDialog;
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevVisitsLengthRef = useRef(visits.length);
  const [highlightedVisitId, setHighlightedVisitId] = useState<string | null>(
    null
  );
  const pendingScrollToIndex = useRef<number | null>(null);
  const pendingHighlightId = useRef<string | null>(null);
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const dialogContext = useContext(DialogStackContext);
  const prevActiveIndexRef = useRef(dialogContext.activeIndex);

  const clearHighlightAfterDelay = useCallback(() => {
    if (highlightTimeoutRef.current) {
      clearTimeout(highlightTimeoutRef.current);
    }
    highlightTimeoutRef.current = setTimeout(() => {
      setHighlightedVisitId(null);
    }, 1000);
  }, []);

  useEffect(() => {
    const wasActive = prevActiveIndexRef.current === STEP_INDEX;
    const isActive = dialogContext.activeIndex === STEP_INDEX;
    prevActiveIndexRef.current = dialogContext.activeIndex;
    if (!wasActive && isActive) {
      const container = containerRef.current;
      if (container) {
        container.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, [dialogContext.activeIndex]);

  useEffect(() => {
    if (visits.length > prevVisitsLengthRef.current) {
      const newId = visits[visits.length - 1]?.id;
      const frameId = requestAnimationFrame(() => {
        setHighlightedVisitId(newId);
        const container = containerRef.current;
        if (container) {
          container.scrollTo({
            top: container.scrollHeight,
            behavior: 'smooth'
          });
        }
      });
      clearHighlightAfterDelay();
      prevVisitsLengthRef.current = visits.length;
      return () => {
        cancelAnimationFrame(frameId);
      };
    }
    prevVisitsLengthRef.current = visits.length;
  }, [visits, clearHighlightAfterDelay]);

  const isElementFullyVisible = useCallback(
    (element: HTMLElement, container: HTMLElement) => {
      const elementRect = element.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      return (
        elementRect.top >= containerRect.top &&
        elementRect.bottom <= containerRect.bottom
      );
    },
    []
  );

  useEffect(() => {
    if (pendingScrollToIndex.current !== null) {
      const targetIndex = pendingScrollToIndex.current;
      const targetVisit = visits[targetIndex];
      if (targetVisit) {
        const cardElement = cardRefs.current.get(targetVisit.id);
        const container = containerRef.current;
        if (cardElement && container) {
          if (!isElementFullyVisible(cardElement, container)) {
            cardElement.scrollIntoView({ behavior: 'instant', block: 'start' });
          }
        }
      }
      pendingScrollToIndex.current = null;
    }
    if (pendingHighlightId.current !== null) {
      setHighlightedVisitId(pendingHighlightId.current);
      clearHighlightAfterDelay();
      pendingHighlightId.current = null;
    }
  }, [visits, clearHighlightAfterDelay, isElementFullyVisible]);

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  const handleMoveUp = useCallback(
    (index: number) => {
      if (index > 0) {
        const visitId = visits[index]?.id;
        pendingScrollToIndex.current = index - 1;
        pendingHighlightId.current = visitId;
        onMoveVisit(index, index - 1);
      }
    },
    [onMoveVisit, visits]
  );

  const handleMoveDown = useCallback(
    (index: number) => {
      if (index < visits.length - 1) {
        const visitId = visits[index]?.id;
        pendingScrollToIndex.current = index + 1;
        pendingHighlightId.current = visitId;
        onMoveVisit(index, index + 1);
      }
    },
    [onMoveVisit, visits]
  );

  const setCardRef = useCallback(
    (id: string, element: HTMLDivElement | null) => {
      if (element) {
        cardRefs.current.set(id, element);
      } else {
        cardRefs.current.delete(id);
      }
    },
    []
  );

  if (visits.length === 0) {
    return (
      <div className="px-4! py-4 ps-10 h-[470px] flex items-center justify-center">
        <Empty className="border-none">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarBlankIcon size={18} weight="duotone" />
            </EmptyMedia>
            <EmptyTitle>
              {t('patientDetail.treatmentPlanDialog.emptyVisitsTitle')}
            </EmptyTitle>
            <EmptyDescription>
              {t('patientDetail.treatmentPlanDialog.emptyVisitsDescription')}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="ps-4 pe-3 py-4 h-[470px] overflow-y-auto overflow-x-hidden w-full scrollbar-gutter-stable"
    >
      <div className="flex flex-col w-full gap-y-3">
        {visits.map((visit, index) => (
          <div
            key={visit.id}
            ref={(el) => setCardRef(visit.id, el)}
            className="scroll-mt-4"
          >
            <VisitCard
              index={index}
              form={form}
              onRemove={() => onRemoveVisit(index)}
              onMoveUp={() => handleMoveUp(index)}
              onMoveDown={() => handleMoveDown(index)}
              onOpenTeethDialog={onOpenTeethDialog}
              isFirst={index === 0}
              isLast={index === visits.length - 1}
              isNew={visit.id === highlightedVisitId}
              dentists={props.dentists}
              defaultDentistId={props.defaultDentistId}
              isDentistRole={props.isDentistRole}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
