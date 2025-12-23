import { LightningIcon } from '@phosphor-icons/react';
import { ChevronLeftIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { PricingDialog } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SparklesCore } from '@/components/ui/sparkles';
import { usePricingDialog } from '@/hooks/common/pricing-dialog';
import type { SidebarHook } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

interface UpgradeReminderProps {
  sidebar: SidebarHook;
}

export function UpgradeReminder(props: UpgradeReminderProps) {
  const { t } = useTranslation();
  const pricingDialog = usePricingDialog();
  const sparkleColor = getComputedStyle(document.documentElement)
    .getPropertyValue('--text-secondary')
    .trim();
  const handleOpenPricing = () => {
    pricingDialog.setOpen(true);
  };
  return (
    <div className="mt-auto overflow-hidden">
      <Card
        className={cn(
          'flex items-start px-4 min-w-[209px] gap-y-2 overflow-hidden group/upgrade bg-background-base relative transition-all duration-300 cursor-pointer',
          !props.sidebar.isOpen ? 'opacity-0 translate-x-4' : 'opacity-100'
        )}
        onClick={handleOpenPricing}
      >
        <div className="absolute top-0 start-0 w-28 h-28 pointer-events-none opacity-60">
          <SparklesCore
            background="transparent"
            minSize={0.5}
            maxSize={1.5}
            particleDensity={800}
            className="w-full h-full"
            particleColor={sparkleColor}
            speed={2}
          />
          <div className="absolute inset-0 bg-linear-to-bl from-transparent via-background-base/40 to-background-base pointer-events-none" />
        </div>
        <CardHeader className="flex gap-x-2 w-full">
          <LightningIcon className="size-7" weight="duotone" />
        </CardHeader>
        <CardContent className="flex flex-col gap-y-3 w-full">
          <p className="text-md font-bold">
            {t('sidebar.upgradeReminder.title')}
          </p>
          <Progress value={40} className="h-1.5" />
          <div className="text-text-secondary text-sm">
            <p>{t('sidebar.upgradeReminder.daysLeft', { days: 4 })}</p>
            <p>{t('sidebar.upgradeReminder.prompt')}</p>
          </div>
          <Button
            variant="link"
            size="link"
            suffixIcon={<ChevronLeftIcon className="size-4" />}
          >
            {t('sidebar.upgradeReminder.choosePlan')}
          </Button>
        </CardContent>
      </Card>
      <PricingDialog pricingDialog={pricingDialog} />
    </div>
  );
}
