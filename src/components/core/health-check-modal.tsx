import { useCallback, useEffect, useRef } from 'react';

import { GearIcon, WifiSlashIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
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

export function HealthCheckModal() {
  const { t } = useTranslation();
  const isBackendDown = useHealthCheckStore((state) => state.isBackendDown);
  const isChecking = useHealthCheckStore((state) => state.isChecking);
  const setBackendDown = useHealthCheckStore((state) => state.setBackendDown);
  const setChecking = useHealthCheckStore((state) => state.setChecking);
  const setLastCheckTime = useHealthCheckStore(
    (state) => state.setLastCheckTime
  );
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isInitialCheckDoneRef = useRef(false);

  const performHealthCheck = useCallback(async () => {
    setChecking(true);
    const isHealthy = await checkHealth();
    setChecking(false);
    setLastCheckTime(Date.now());

    if (isHealthy && isBackendDown) {
      setBackendDown(false);
    } else if (!isHealthy && !isBackendDown) {
      // Only set down after initial check is done (avoid blocking on first load)
      if (isInitialCheckDoneRef.current) {
        setBackendDown(true);
      }
    }

    if (!isInitialCheckDoneRef.current) {
      isInitialCheckDoneRef.current = true;
    }

    return isHealthy;
  }, [isBackendDown, setBackendDown, setChecking, setLastCheckTime]);

  const handleRetry = useCallback(async () => {
    const isHealthy = await performHealthCheck();
    if (isHealthy) {
      setBackendDown(false);
    }
  }, [performHealthCheck, setBackendDown]);

  // Initial health check and periodic checks
  useEffect(() => {
    // Perform initial check
    performHealthCheck();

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

  return (
    <Dialog open={isBackendDown}>
      <DialogContent
        showCloseButton={false}
        className="max-w-md gap-0 overflow-hidden p-0"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <div className="relative">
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
            <DialogTitle className="text-xl font-semibold text-text-primary">
              {t('common.backendDown.title' as never)}
            </DialogTitle>
            <DialogDescription className="mt-3 max-w-xs text-sm leading-relaxed text-text-secondary text-center">
              {t('common.backendDown.description' as never)}
            </DialogDescription>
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
                    {t('common.backendDown.reconnecting' as never)}
                  </>
                ) : (
                  t('common.backendDown.tryAgain' as never)
                )}
              </Button>
            </div>
            {isChecking && (
              <p className="mt-4 animate-pulse text-xs text-text-tertiary">
                {t('common.backendDown.reconnecting' as never)}
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
