import { CreditCardIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import type { SubscriptionBlockerReason } from '@/utils/common/subscription-access';

interface SubscriptionAccessIconProps {
  reason: SubscriptionBlockerReason;
}

export function SubscriptionAccessIcon(props: SubscriptionAccessIconProps) {
  const Icon =
    props.reason === 'trial-expired' ? WarningCircleIcon : CreditCardIcon;

  return (
    <div className="relative mb-6">
      <div className="flex size-20 items-center justify-center rounded-full bg-linear-to-br from-primary/20 to-primary/5 ring-4 ring-primary/10">
        <Icon className="size-10 text-primary" weight="duotone" />
      </div>
      <motion.div
        initial={{ scale: 0.9, opacity: 0.8 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          duration: 1.6,
          repeat: Infinity,
          repeatType: 'reverse'
        }}
        className="absolute -bottom-1 -end-1 flex size-8 items-center justify-center rounded-full bg-background-elevated ring-2 ring-background-base"
      >
        <CreditCardIcon className="size-5 text-text-tertiary" weight="fill" />
      </motion.div>
    </div>
  );
}
