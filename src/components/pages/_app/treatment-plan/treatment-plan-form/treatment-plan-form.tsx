import { useEffect, useRef } from 'react';

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarCheckIcon,
  NoteIcon,
  PlusIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';

import { SectionHeader } from './section-header';
import { VisitTimelineCard } from './visit-timeline-card';

interface TreatmentPlanFormProps {
  treatmentPlan: UseTreatmentPlanHook;
}

type SectionId = 'details' | 'visits';

export function TreatmentPlanForm(props: TreatmentPlanFormProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;

  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<SectionId, HTMLDivElement | null>>({
    details: null,
    visits: null
  });
  const visitCardRefs = useRef<Map<number, HTMLDivElement | null>>(new Map());

  useEffect(() => {
    if (tp.shouldScrollToNewVisit && tp.highlightedVisitIndex !== null) {
      const timeoutId = setTimeout(() => {
        const visitCard = visitCardRefs.current.get(tp.highlightedVisitIndex!);
        if (visitCard) {
          visitCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          window.scrollTo({
            top: document.body.scrollHeight,
            behavior: 'smooth'
          });
        }
        tp.setShouldScrollToNewVisit(false);
        setTimeout(() => {
          tp.setHighlightedVisitIndex(null);
        }, 2000);
      }, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [
    tp.shouldScrollToNewVisit,
    tp.highlightedVisitIndex,
    tp.setShouldScrollToNewVisit,
    tp.setHighlightedVisitIndex
  ]);

  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const actionLabel = tp.isEditMode
    ? t('common.save')
    : t('treatmentPlanPage.create');

  const BackIcon = i18n.dir() === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  return (
    <div className="flex flex-col h-full bg-background-base">
      <header className="border-b bg-background-base/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="flex items-center gap-2 max-w-5xl mx-auto w-full px-6 py-3">
          <Button
            type="button"
            variant="outline"
            size="equal"
            onClick={tp.goBack}
            className="shrink-0"
          >
            <BackIcon size={20} weight="regular" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-medium text-text-primary truncate">
              {pageTitle}
            </h1>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={tp.isSubmitting}
            disabled={!tp.hasChanges}
            className="shrink-0 min-w-[140px]"
          >
            {actionLabel}
          </Button>
        </div>
      </header>
      <div ref={containerRef} className="flex-1">
        <div className="max-w-5xl mx-auto p-6 space-y-8">
          <section
            ref={(el: HTMLDivElement | null) => {
              sectionRefs.current.details = el;
            }}
          >
            <SectionHeader
              icon={NoteIcon}
              title={t('treatmentPlanPage.sections.details')}
              subtitle={t('treatmentPlanPage.sections.detailsSubtitle')}
            />
            <Card className="mt-4 overflow-hidden">
              <CardContent className="pt-6 space-y-5">
                <FormField
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        {t('treatmentPlanPage.planName')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          autoFocus
                          placeholder={t(
                            'treatmentPlanPage.planNamePlaceholder'
                          )}
                          className="h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between">
                        <FormLabel className="text-sm font-medium">
                          {t('treatmentPlanPage.description')}
                        </FormLabel>
                      </div>
                      <FormControl>
                        <Textarea
                          placeholder={t(
                            'treatmentPlanPage.descriptionPlaceholder'
                          )}
                          className="min-h-24 resize-none"
                          maxLength={2000}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="branchId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        {t('treatmentPlanPage.branch')}
                      </FormLabel>
                      <Select
                        value={field.value ?? ''}
                        onValueChange={field.onChange}
                        disabled={tp.isSubmitting}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11">
                            <SelectValue
                              placeholder={t(
                                'treatmentPlanPage.branchPlaceholder'
                              )}
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {tp.branches.map((branch) => (
                            <SelectItem key={branch.id} value={branch.id}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </section>
          <section
            id="visits"
            ref={(el: HTMLDivElement | null) => {
              sectionRefs.current.visits = el;
            }}
            className="pb-8 scroll-mt-16"
          >
            <div className="flex items-center justify-between">
              <SectionHeader
                icon={CalendarCheckIcon}
                title={t('treatmentPlanPage.sections.visits')}
                subtitle={t('treatmentPlanPage.sections.visitsSubtitle')}
              />
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={tp.addVisit}
                className="gap-2"
              >
                <PlusIcon size={18} weight="bold" />
                {t('treatmentPlanPage.addVisit')}
              </Button>
            </div>
            {tp.visits.length === 0 ? (
              <Empty className="mt-6 border border-dashed min-h-[280px]">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarCheckIcon size={20} weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {t('treatmentPlanPage.emptyVisits.title')}
                  </EmptyTitle>
                  <EmptyDescription>
                    {t('treatmentPlanPage.emptyVisits.description')}
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={tp.addVisit}
                    className="gap-2"
                  >
                    <PlusIcon size={18} weight="bold" />
                    {t('treatmentPlanPage.addVisit')}
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <div className="mt-6 relative">
                <div className="absolute start-5 top-0 bottom-0 w-0.5 bg-linear-to-b from-primary via-primary/50 to-transparent" />
                {tp.visits.map((visit, index) => (
                  <VisitTimelineCard
                    key={visit.id}
                    index={index}
                    treatmentPlan={tp}
                    isLast={index === tp.visits.length - 1}
                    isHighlighted={tp.highlightedVisitIndex === index}
                    ref={(el) => {
                      visitCardRefs.current.set(index, el);
                    }}
                  />
                ))}
                <div className="relative flex items-center gap-4 pt-4">
                  <button
                    type="button"
                    onClick={tp.addVisit}
                    className="relative z-10 w-10 h-10 rounded-full bg-background-surface border-2 border-dashed border-border-default text-text-tertiary hover:border-primary hover:text-primary hover:bg-primary/5 transition-all duration-300 flex items-center justify-center cursor-pointer"
                  >
                    <PlusIcon size={18} weight="bold" />
                  </button>
                  <span className="text-sm text-text-secondary">
                    {t('treatmentPlanPage.addAnotherVisit')}
                  </span>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
