import { api } from '@/api';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ConnectionCheckIcon } from '@/components/core/connection-check-overlay/connection-check-icon';
import { Button } from '@/components/ui/button';
import type { ConnectionIssue } from '@/stores/connection';

interface ConnectionCheckContentProps {
  issue: NonNullable<ConnectionIssue>;
}

export function ConnectionCheckContent(props: ConnectionCheckContentProps) {
  const { t } = useTranslation();
  const checkHealth = api.health.hooks.useCheckHealth();
  const isOffline = props.issue === 'offline';
  const translationKey =
    props.issue === 'offline'
      ? 'common.offline'
      : props.issue === 'rate-limited'
        ? 'common.rateLimited'
        : 'common.backendDown';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2, delay: 0.1 }}
      className="max-w-md w-full mx-4"
    >
      <div className="flex flex-col items-center px-8 py-10 text-center">
        <ConnectionCheckIcon {...props} />
        <h2 className="text-xl font-semibold text-text-primary">
          {t(`${translationKey}.title`)}
        </h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-text-secondary text-center">
          {t(`${translationKey}.description`)}
        </p>
        {!isOffline && (
          <div className="mt-8 w-full">
            <Button
              variant="primary"
              size="xl"
              layout="full"
              className="text-md"
              onClick={() => checkHealth.mutate()}
              loading={checkHealth.isPending}
            >
              {t(`${translationKey}.tryAgain`)}
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
