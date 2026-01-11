import { useCallback, useEffect, useRef } from 'react';

import { GearIcon, WifiSlashIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Button } from '@/components/ui/button';
import { useHealthCheckStore } from '@/stores/health-check';

const HEALTH_CHECK_INTERVAL = 10000; // 10 seconds
const HEALTH_CHECK_TIMEOUT = 5000; // 5 seconds timeout

const GEAR_ANIMATION = {
  animate: {
    rotate: 360
  },
  transition: {
    duration: 4,
    repeat: Infinity,
    ease: 'linear' as const
  }
};

async function checkHealth(): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT);

  try {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
    const response = await fetch(`${baseUrl}/api/v1/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    clearTimeout(timeoutId);
    return response.ok;
  } catch {
    clearTimeout(timeoutId);
    return false;
  }
}

export function HealthCheckOverlay() {
  const { t } = useTranslation();
  const isBackendDown = useHealthCheckStore((state) => state.isBackendDown);
  const isChecking = useHealthCheckStore((state) => state.isChecking);
  const isInitialCheckComplete = useHealthCheckStore(
    (state) => state.isInitialCheckComplete
  );
  const setBackendDown = useHealthCheckStore((state) => state.setBackendDown);
  const setChecking = useHealthCheckStore((state) => state.setChecking);
  const setLastCheckTime = useHealthCheckStore(
    (state) => state.setLastCheckTime
  );
  const setInitialCheckComplete = useHealthCheckStore(
    (state) => state.setInitialCheckComplete
  );
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const performHealthCheck = useCallback(
    async (isInitialCheck = false) => {
      setChecking(true);
      const isHealthy = await checkHealth();
      setChecking(false);
      setLastCheckTime(Date.now());

      if (isHealthy) {
        setBackendDown(false);
      } else {
        setBackendDown(true);
      }

      if (isInitialCheck) {
        setInitialCheckComplete(true);
      }

      return isHealthy;
    },
    [setBackendDown, setChecking, setLastCheckTime, setInitialCheckComplete]
  );

  const handleRetry = useCallback(async () => {
    await performHealthCheck();
  }, [performHealthCheck]);

  // Initial health check and periodic checks
  useEffect(() => {
    // Perform initial check
    performHealthCheck(true);

    // Set up periodic health checks
    intervalRef.current = setInterval(() => {
      performHealthCheck();
    }, HEALTH_CHECK_INTERVAL);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [performHealthCheck]);

  // When backend is down, check more frequently
  useEffect(() => {
    if (!isBackendDown) {
      return;
    }

    const fastCheckInterval = setInterval(() => {
      performHealthCheck();
    }, 5000); // Check every 5 seconds when down

    return () => {
      clearInterval(fastCheckInterval);
    };
  }, [isBackendDown, performHealthCheck]);

  // Show overlay if backend is down OR if initial check is not complete
  const showOverlay = isBackendDown || !isInitialCheckComplete;

  return (
    <AnimatePresence>
      {showOverlay && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-100 flex items-center justify-center bg-background-base/80 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, delay: 0.1 }}
            className="relative max-w-md w-full mx-4 rounded-xl border border-border-default bg-background-base shadow-xl overflow-hidden"
          >
            <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-transparent" />
            <div className="relative flex flex-col items-center px-8 py-10 text-center">
              <div className="relative mb-6">
                <div className="flex size-20 items-center justify-center rounded-full bg-linear-to-br from-primary/20 to-primary/5 ring-4 ring-primary/10">
                  <WifiSlashIcon
                    className="size-10 text-primary"
                    weight="duotone"
                  />
                </div>
                <motion.div
                  className="absolute -bottom-1 -end-1 flex size-8 items-center justify-center rounded-full bg-background-elevated ring-2 ring-background-base"
                  {...GEAR_ANIMATION}
                >
                  <GearIcon className="size-5 text-text-tertiary" weight="fill" />
                </motion.div>
              </div>
              <h2 className="text-xl font-semibold text-text-primary">
                {t('common.backendDown.title')}
              </h2>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-text-secondary text-center">
                {t('common.backendDown.description')}
              </p>
              <div className="mt-8 w-full">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full gap-2"
                  onClick={handleRetry}
                  disabled={isChecking}
                >
                  {isChecking ? (
                    <>
                      <LoadingSpinner size="sm" color="white" removePadding />
                      {t('common.backendDown.reconnecting')}
                    </>
                  ) : (
                    t('common.backendDown.tryAgain')
                  )}
                </Button>
              </div>
              {isChecking && (
                <p className="mt-4 animate-pulse text-xs text-text-tertiary">
                  {t('common.backendDown.reconnecting')}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Re-export with old name for backwards compatibility
export { HealthCheckOverlay as HealthCheckModal };
