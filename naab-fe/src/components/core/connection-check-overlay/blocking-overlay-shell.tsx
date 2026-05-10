import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { QuickActions } from '@/components/common/quick-actions/quick-actions';
import { cn } from '@/utils/common/cn';

interface BlockingOverlayShellProps {
  children: ReactNode;
  className?: string;
  showQuickActions?: boolean;
}

export function BlockingOverlayShell(props: BlockingOverlayShellProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'pointer-events-auto fixed inset-0 z-100 flex items-center justify-center bg-background-base',
        props.className
      )}
    >
      {(props.showQuickActions ?? true) && <QuickActions />}
      {props.children}
    </motion.div>
  );
}
