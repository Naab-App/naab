import {
  BellIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon
} from '@phosphor-icons/react';

import { Avatar, AvatarFallback } from '../ui/avatar';
import { Separator } from '../ui/separator';
import { Button } from '@/components/ui/button';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { cn } from '@/utils/common';

export function AppHeader() {
  const breadcrumbs = useBreadcrumbs();

  return (
    <div className="flex items-center justify-between ps-6 border-b border-border-default bg-background-base">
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
      <div className="flex items-center">
        <Button
          className="size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0"
          variant="ghost"
          size="equal"
        >
          <BellIcon className="size-6 text-text-secondary" />
        </Button>
        <Separator orientation="vertical" containerClassName="h-16" />
        <Button
          className="h-16 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 ps-3 pe-5"
          variant="ghost"
          size="equal"
        >
          <Avatar className="size-10">
            <AvatarFallback className="bg-primary/15">أ</AvatarFallback>
          </Avatar>
          <div className="flex flex-col items-start">
            <p className="text-sm group-hover:text-primary duration-200 transition-colors">
              د. أحمد
            </p>
            <p className="text-xs text-text-tertiary group-hover:text-text-secondary duration-200 transition-colors">
              جراحة أسنان متقدمة
            </p>
          </div>
          <CaretDownIcon className="size-4.5 text-text-tertiary ms-1.5 group-hover:text-text-secondary duration-200 transition-colors" />
        </Button>
      </div>
    </div>
  );
}
