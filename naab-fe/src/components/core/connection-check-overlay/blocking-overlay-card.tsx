import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

interface BlockingOverlayCardProps {
  children: ReactNode;
  className?: string;
}

export function BlockingOverlayCard(props: BlockingOverlayCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2, delay: 0.1 }}
      className={cn('mx-4 w-full max-w-md', props.className)}
    >
      {props.children}
    </motion.div>
  );
}
