import { useEffect, useRef } from 'react';
import { api } from '@/api';
import { addNotificationToCache } from '@/api/notifications/cache-utils';
import type { NotificationResponse } from '@/api/notifications/types';
import type { MyPermissionsResponse } from '@/api/permissions/types';
import { appEnv } from '@/config/env';
import { SSEClient } from '@/lib/sse/client';
import type { SSEConnectionStatus, SSEEventMap } from '@/lib/sse/types';
import { useBatcher } from '@tanstack/react-pacer';
import type { QueryClient } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import type { NavigateOptions } from '@tanstack/react-router';
import { useNavigate } from '@tanstack/react-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useNotificationsStore } from '@/stores/notifications';
import { useSSEStore } from '@/stores/sse';
import { canAccessPathname } from '@/utils/core/permission-evaluator';

const SSE_ENDPOINT = `${appEnv.VITE_API_BASE_URL}/api/v1/sse/stream`;

const ENTITY_TO_QUERY_KEYS: Record<string, readonly (readonly unknown[])[]> = {
  patients: [api.patients.keys.all],
  visits: [api.visits.keys.all],
  invoices: [api.invoices.keys.all],
  stock: [api.stock.keys.all],
  branches: [api.branches.keys.all],
  treatments: [api.treatments.keys.all],
  dentists: [api.dentists.keys.all],
  expenses: [api.expenses.keys.all],
  allergies: [api.allergies.keys.all],
  'patient-attachments': [api.patientAttachments.keys.all],
  exports: [api.exports.keys.all],
  notifications: [api.notifications.keys.all],
  treasury: [api.treasury.keys.all],
  families: [api.families.keys.all],
  'prescription-templates': [api.prescriptionTemplates.keys.all]
};

interface SSEHandlerDeps {
  queryClient: QueryClient;
  navigate: (opts: NavigateOptions) => void;
  t: TFunction;
  setHasNewNotification: (value: boolean) => void;
  addExportToInvalidationBatch: (id: string) => void;
}

function handleNotificationEvent(
  deps: SSEHandlerDeps,
  notification: NotificationResponse
): void {
  addNotificationToCache(deps.queryClient, notification);
  deps.setHasNewNotification(true);

  if (notification.type === 'export_ready') {
    deps.addExportToInvalidationBatch(notification.id);
    toast.success(deps.t('notifications.types.exportReady.title'), {
      action: {
        label: deps.t('reports.actions.open'),
        onClick: () => deps.navigate({ to: '/reports' })
      }
    });
  }

  if (notification.type === 'visit_assigned') {
    const metadata = notification.metadata as Record<string, string> | null;
    deps.queryClient.invalidateQueries({ queryKey: api.visits.keys.all });
    toast.info(deps.t('notifications.types.visitAssigned.title'), {
      description: deps.t('notifications.types.visitAssigned.description', {
        assignedBy: metadata?.assignedBy ?? '',
        patientName: metadata?.patientName ?? ''
      }),
      action: {
        label: deps.t('notifications.types.visitAssigned.action'),
        onClick: () => deps.navigate({ to: '/schedule' })
      }
    });
  }

  if (notification.type === 'clinic_invited') {
    const metadata = notification.metadata as Record<string, string> | null;
    deps.queryClient.invalidateQueries({
      queryKey: api.clinics.keys.userInvitations
    });
    toast.info(deps.t('notifications.types.clinicInvited.title'), {
      description: deps.t('notifications.types.clinicInvited.description', {
        inviterName: metadata?.inviterName ?? '',
        organizationName: metadata?.organizationName ?? ''
      })
    });
  }
}

function getCachedPermissionsData(
  queryClient: QueryClient
): MyPermissionsResponse | null {
  const session = queryClient.getQueryData(api.auth.keys.getSession) as
    | Awaited<ReturnType<typeof api.auth.functions.getSession>>
    | undefined;
  const sessionData = session?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const organizationId = sessionData?.activeOrganizationId ?? null;
  const userId = session?.data?.user?.id ?? null;

  if (!organizationId || !userId) return null;

  return (
    queryClient.getQueryData(
      api.permissions.keys.my({ organizationId, userId })
    ) ?? null
  ) as MyPermissionsResponse | null;
}

async function handlePermissionChangedEvent(
  deps: SSEHandlerDeps
): Promise<void> {
  toast.info(deps.t('notifications.types.permissionChanged.title'));
  await deps.queryClient.refetchQueries({
    queryKey: api.permissions.keys.all
  });

  const permissionsData = getCachedPermissionsData(deps.queryClient);
  if (!permissionsData) return;

  const currentPathname = window.location.pathname;
  if (!canAccessPathname(currentPathname, permissionsData)) {
    deps.navigate({ to: '/dashboard', replace: true });
  }
}

function handleDataInvalidateEvent(
  deps: SSEHandlerDeps,
  data: SSEEventMap['data_invalidate']
): void {
  const queryKeys = ENTITY_TO_QUERY_KEYS[data.entity];
  if (queryKeys) {
    for (const queryKey of queryKeys) {
      deps.queryClient.invalidateQueries({ queryKey, refetchType: 'active' });
    }
  }
}

function handleReconnectCatchUp(deps: SSEHandlerDeps): void {
  deps.queryClient.invalidateQueries({ queryKey: api.permissions.keys.all });
  deps.queryClient.invalidateQueries({ queryKey: api.clinics.keys.active });

  const entityGroups = Object.values(ENTITY_TO_QUERY_KEYS);
  entityGroups.forEach((queryKeys, index) => {
    setTimeout(() => {
      for (const queryKey of queryKeys) {
        deps.queryClient.invalidateQueries({ queryKey, refetchType: 'active' });
      }
    }, index * 100);
  });
}

export function useSSE() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const setConnectionStatus = useSSEStore((state) => state.setConnectionStatus);
  const setHasNewNotification = useNotificationsStore(
    (state) => state.setHasNewNotification
  );

  const exportInvalidationBatcher = useBatcher(
    (_notificationIds: string[]) => {
      queryClient.invalidateQueries({ queryKey: api.exports.keys.lists() });
    },
    {
      wait: 300,
      maxSize: 20
    },
    () => null
  );

  const depsRef = useRef<SSEHandlerDeps>({
    queryClient,
    navigate,
    t,
    setHasNewNotification,
    addExportToInvalidationBatch: (id: string) =>
      exportInvalidationBatcher.addItem(id)
  });

  depsRef.current = {
    queryClient,
    navigate,
    t,
    setHasNewNotification,
    addExportToInvalidationBatch: (id: string) =>
      exportInvalidationBatcher.addItem(id)
  };

  const previousStatusRef = useRef<SSEConnectionStatus>('disconnected');

  useEffect(() => {
    const client = new SSEClient({
      url: SSE_ENDPOINT,
      onStatusChange: (status) => {
        const previousStatus = previousStatusRef.current;
        previousStatusRef.current = status;
        setConnectionStatus(status);

        if (
          status === 'connected' &&
          (previousStatus === 'reconnecting' ||
            previousStatus === 'disconnected')
        ) {
          handleReconnectCatchUp(depsRef.current);
        }

        if (status === 'failed') {
          toast.error(depsRef.current.t('sse.connectionFailed'), {
            duration: Infinity,
            action: {
              label: depsRef.current.t('sse.retry'),
              onClick: () => client.reconnect()
            }
          });
        }
      }
    });

    client.on('connected', () => {
      void 0;
    });

    client.on('notification', (notification) => {
      handleNotificationEvent(depsRef.current, notification);
    });

    client.on('permission_changed', () => {
      handlePermissionChangedEvent(depsRef.current);
    });

    client.on('data_invalidate', (data) => {
      handleDataInvalidateEvent(depsRef.current, data);
    });

    client.connect();

    return () => {
      client.disconnect();
    };
  }, [setConnectionStatus]);
}
