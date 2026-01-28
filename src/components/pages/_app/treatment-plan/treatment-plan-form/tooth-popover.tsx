import {
  CheckCircleIcon,
  SealWarningIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { ToothSchema, type ToothStatus } from '@/components/common/teeth-schema';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/utils/common';

interface ToothPopoverProps {
  toothNumber: number;
  status: ToothStatus;
  comment: string;
  onStatusChange: (status: ToothStatus) => void;
  onCommentChange: (comment: string) => void;
}

const STATUS_CONFIG = [
  {
    value: 'healthy' as ToothStatus,
    icon: CheckCircleIcon,
    activeClass: 'bg-emerald-500 text-white border-emerald-500',
    hoverClass: 'hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600',
    ringClass: 'ring-emerald-500/20'
  },
  {
    value: 'warning' as ToothStatus,
    icon: WarningCircleIcon,
    activeClass: 'bg-amber-500 text-white border-amber-500',
    hoverClass: 'hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600',
    ringClass: 'ring-amber-500/20'
  },
  {
    value: 'danger' as ToothStatus,
    icon: SealWarningIcon,
    activeClass: 'bg-rose-500 text-white border-rose-500',
    hoverClass: 'hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600',
    ringClass: 'ring-rose-500/20'
  }
];

export function ToothPopover(props: ToothPopoverProps) {
  const { t } = useTranslation();

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg tabular-nums transition-all duration-200',
              props.status === 'healthy' &&
              'bg-linear-to-br from-emerald-50 to-emerald-100 text-emerald-700 ring-1 ring-emerald-200',
              props.status === 'warning' &&
              'bg-linear-to-br from-amber-50 to-amber-100 text-amber-700 ring-1 ring-amber-200',
              props.status === 'danger' &&
              'bg-linear-to-br from-rose-50 to-rose-100 text-rose-700 ring-1 ring-rose-200'
            )}
          >
            <ToothSchema
              tooth={props.toothNumber}
              size={28}
              status={props.status}
            />
          </div>
          <div>
            <span className="text-sm font-semibold text-text-primary">
              {t('treatmentPlanPage.toothTitle', {
                number: props.toothNumber
              })}
            </span>
            <p className="text-xs text-text-tertiary mt-0.5">
              {t(`treatmentPlanPage.teethStatus.${props.status}`)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {STATUS_CONFIG.map((config) => {
            const Icon = config.icon;
            const isActive = props.status === config.value;
            return (
              <button
                key={config.value}
                type="button"
                onClick={() => props.onStatusChange(config.value)}
                className={cn(
                  'w-9 h-9 rounded-lg border-2 flex items-center justify-center transition-all duration-200 cursor-pointer',
                  isActive
                    ? cn(config.activeClass, 'ring-2', config.ringClass)
                    : cn(
                      'border-border-default bg-background-surface text-text-tertiary',
                      config.hoverClass
                    )
                )}
                title={t(`treatmentPlanPage.teethStatus.${config.value}`)}
              >
                <Icon size={18} weight={isActive ? 'fill' : 'regular'} />
              </button>
            );
          })}
        </div>
      </div>
      <Textarea
        value={props.comment}
        onChange={(e) => props.onCommentChange(e.target.value)}
        placeholder={t('treatmentPlanPage.toothCommentPlaceholder')}
        maxLength={1000}
        className={cn(
          'min-h-[80px] resize-none text-sm transition-all duration-200',
          'focus:ring-2 focus:ring-offset-0',
          props.status === 'healthy' && 'focus:ring-emerald-500/20 focus:border-emerald-300',
          props.status === 'warning' && 'focus:ring-amber-500/20 focus:border-amber-300',
          props.status === 'danger' && 'focus:ring-rose-500/20 focus:border-rose-300'
        )}
      />
    </div>
  );
}
