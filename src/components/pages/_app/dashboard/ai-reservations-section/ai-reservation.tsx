import {
  CaretLeftIcon,
  CheckIcon,
  ClockIcon,
  FlowerTulipIcon,
  WhatsappLogoIcon,
  XIcon
} from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function AIReservation() {
  return (
    <Card className="group px-4 cursor-pointer bg-background-base pe-2">
      <CardContent className="flex gap-x-3 items-center">
        <div className="relative flex justify-center items-center h-11 bg-secondary size-12 rounded-3xl overflow-hidden">
          <WhatsappLogoIcon className="text-secondary-foreground size-6" />
        </div>
        <div className="flex flex-col ms-1">
          <p className="text-text-primary text-base">أحمد محمد التميمي</p>
          <p className="flex gap-x-0.5 items-center text-text-tertiary text-sm">
            <span>
              <ClockIcon />
            </span>
            الإثنين - 4:30 م حتى 5:30 م
          </p>
        </div>
        <div className="ms-auto flex items-center gap-x-1">
          <Button
            size="equal"
            variant="ghost"
            className="p-1"
            prefixIcon={<XIcon className="size-5 text-text-tertiary" />}
          />
          <Button
            size="equal"
            variant="ghost"
            className="p-1"
            prefixIcon={<CheckIcon className="size-5 text-text-tertiary" />}
          />
        </div>
      </CardContent>
    </Card>
  );
}
