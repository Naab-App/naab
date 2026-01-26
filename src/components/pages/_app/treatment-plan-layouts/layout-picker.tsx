import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import type { LayoutType } from '@/routes/_app/demo.treatment-plan-layouts.$layout';
import { cn } from '@/utils/common';

interface LayoutPickerProps {
  currentLayout: LayoutType;
}

const LAYOUTS: { id: LayoutType; labelKey: string; description: string }[] = [
  {
    id: 'layout-a',
    labelKey: 'treatmentPlanLayouts.layoutPicker.layoutA',
    description: 'Two-column: Plan Details + Visits'
  },
  {
    id: 'layout-b',
    labelKey: 'treatmentPlanLayouts.layoutPicker.layoutB',
    description: 'Visits + Persistent Teeth Diagram'
  },
  {
    id: 'layout-c',
    labelKey: 'treatmentPlanLayouts.layoutPicker.layoutC',
    description: 'Master-Detail'
  },
  {
    id: 'layout-d',
    labelKey: 'treatmentPlanLayouts.layoutPicker.layoutD',
    description: 'Horizontal Stepper Wizard'
  },
  {
    id: 'layout-e',
    labelKey: 'treatmentPlanLayouts.layoutPicker.layoutE',
    description: 'Timeline Layout'
  },
  {
    id: 'layout-g',
    labelKey: 'treatmentPlanLayouts.layoutPicker.layoutG',
    description: 'Tabs Layout'
  },
  {
    id: 'layout-h',
    labelKey: 'treatmentPlanLayouts.layoutPicker.layoutH',
    description: 'Accordion + Sticky Footer'
  },
  {
    id: 'layout-i',
    labelKey: 'treatmentPlanLayouts.layoutPicker.layoutI',
    description: 'Split with Always-Visible Teeth'
  }
];

export function LayoutPicker(props: LayoutPickerProps) {
  const { t } = useTranslation();

  return (
    <div className="border-b bg-background-surface px-4 py-2">
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
        <span className="text-xs font-medium text-text-secondary shrink-0">
          {t('treatmentPlanLayouts.layoutPicker.title')}:
        </span>
        <div className="flex items-center gap-1">
          {LAYOUTS.map((layout) => (
            <Link
              key={layout.id}
              to="/demo/treatment-plan-layouts/$layout"
              params={{ layout: layout.id }}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap',
                props.currentLayout === layout.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background-base text-text-secondary hover:bg-background-base/80 hover:text-text-primary'
              )}
              title={layout.description}
            >
              {t(layout.labelKey, {
                defaultValue: layout.id
                  .replace('layout-', 'Layout ')
                  .toUpperCase()
              })}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
