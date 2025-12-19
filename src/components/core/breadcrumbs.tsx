import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { cn } from '@/utils/common';

export function Breadcrumbs() {
  const breadcrumbs = useBreadcrumbs();

  if (breadcrumbs.isHidden) {
    return null;
  }

  return (
    <div className="flex items-center justify-between px-6 py-3 border-b border-border-default bg-background-base">
      <nav aria-label="Breadcrumb" className="flex items-center gap-x-2">
        {breadcrumbs.items.map((item, index) => (
          <div key={item.href} className="flex items-center gap-x-2">
            <Button
              variant="link"
              size="link"
              className={cn(
                'text-sm text-text-secondary gap-x-1',
                item.isCurrent && 'text-secondary-foreground cursor-default'
              )}
              prefixIcon={item.icon}
              onClick={() => breadcrumbs.navigate(item.href)}
            >
              <span className="whitespace-nowrap">{item.label}</span>
            </Button>
            {index < breadcrumbs.items.length - 1 &&
              (breadcrumbs.direction === 'rtl' ? (
                <CaretLeftIcon className="size-4 text-text-tertiary" />
              ) : (
                <CaretRightIcon className="size-4 text-text-tertiary" />
              ))}
          </div>
        ))}
      </nav>
    </div>
  );
}
