import { ClockIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { cn } from '@/utils/common/cn';

interface NextVisitProps {
  sidebar: SidebarHook;
}

const TIME_LEFT = '30:00';

export function NextVisit(props: NextVisitProps) {
  const { t } = useTranslation();
  const label = t('sidebar.nextVisit.label');
  const tooltipLabel = t('sidebar.nextVisit.tooltip', {
    time: TIME_LEFT
  });

  if (!props.sidebar.isOpen) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <div
              className={cn(
                'flex items-center mt-auto rounded-xl bg-secondary p-3 overflow-hidden group/visit transition-colors duration-300',
                'cursor-pointer hover:bg-secondary-hover active:bg-secondary-active'
              )}
            >
              <div className="flex flex-1/4 items-center gap-x-1">
                <div className="relative size-5 text-secondary-foreground shrink-0">
                  <ClockIcon
                    className="size-5 absolute top-0 start-0 transition-opacity duration-150 opacity-100 group-hover/visit:opacity-0"
                    weight="regular"
                  />
                  <XIcon
                    className="size-5 absolute top-0 start-0 transition-opacity duration-150 opacity-0 group-hover/visit:opacity-100"
                    weight="regular"
                  />
                </div>
                <p className="text-sm flex whitespace-nowrap transition-opacity duration-300 opacity-0">
                  <span className="font-medium block mt-px">
                    {TIME_LEFT}&nbsp;
                  </span>
                  {label}
                </p>
              </div>
              <Button
                size="equal"
                variant="ghost"
                className="p-1"
                prefixIcon={
                  <XIcon
                    className="size-3 text-secondary-foreground"
                    weight="regular"
                  />
                }
              />
            </div>
          }
        />
        <TooltipContent side="left">{tooltipLabel}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center mt-auto rounded-xl bg-secondary p-3 overflow-hidden group/visit transition-colors duration-300'
      )}
    >
      <div className="flex flex-1/4 items-center gap-x-1">
        <div className="relative size-5 text-secondary-foreground shrink-0">
          <ClockIcon
            className="size-5 absolute top-0 start-0 transition-opacity duration-150 opacity-100"
            weight="regular"
          />
          <XIcon
            className="size-5 absolute top-0 start-0 transition-opacity duration-150 opacity-0"
            weight="regular"
          />
        </div>
        <p className="text-sm flex whitespace-nowrap transition-opacity duration-300 opacity-100">
          <span className="font-medium block mt-px">{TIME_LEFT}&nbsp;</span>
          {label}
        </p>
      </div>
      <Button
        size="equal"
        variant="ghost"
        className="p-1"
        prefixIcon={
          <XIcon
            className="size-3 text-secondary-foreground"
            weight="regular"
          />
        }
      />
    </div>
  );
}
