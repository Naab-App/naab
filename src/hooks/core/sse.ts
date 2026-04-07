import { useEffect, useRef } from 'react';
import { api } from '@/api';
import {
  patchStockListsAndInfiniteFromDetail,
  removeStockItemFromListCaches
} from '@/api/stock/cache-utils';
import {
  removeInvoiceFromCaches,
  syncInvoiceFromServer
} from '@/api/invoices/cache-utils';
import {
  patchExportInCache,
  syncExportInCache
} from '@/api/exports/cache-utils';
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
import { useOpenAssignedVisitNotification } from '@/hooks/core/use-open-assigned-visit-notification';
import { useNotificationsStore } from '@/stores/notifications';
import { useSSEStore } from '@/stores/sse';
import { canAccessPathname } from '@/utils/core/permission-evaluator';
import { getVisitAssignedNotificationMetadata } from '@/utils/core/visit-assigned-notification';

const SSE_ENDPOINT = `${appEnv.VITE_API_BASE_URL}/api/v1/sse/stream`;

const ACTIVE_REFETCH = { refetchType: 'active' as const };

function invalidateLists(
  client: QueryClient,
  listsKey: readonly unknown[]
): void {
  client.invalidateQueries({ queryKey: listsKey, ...ACTIVE_REFETCH });
}

function syncExportFromServer(client: QueryClient, exportId: string): void {
  void client
    .fetchQuery({
      ...api.exports.queryOptions.detail(exportId),
      staleTime: 0
    })
    .then((exportJob) => {
      syncExportInCache(client, exportJob);
    })
    .catch(() => {
      client.invalidateQueries({
        queryKey: api.exports.keys.detail(exportId),
        ...ACTIVE_REFETCH
      });
      invalidateLists(client, api.exports.keys.lists());
    });
}

function parseNumericMetadataValue(
  value: string | number | undefined
): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function dedupeDataInvalidatePayloads(
  items: SSEEventMap['data_invalidate'][]
): SSEEventMap['data_invalidate'][] {
  const seen = new Set<string>();
  const out: SSEEventMap['data_invalidate'][] = [];
  for (const item of items) {
    const key = `${item.entity}\0${item.id ?? ''}\0${item.action}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(item);
  }

  return out;
}

function applyDataInvalidate(
  client: QueryClient,
  payload: SSEEventMap['data_invalidate']
): void {
  const { entity, action, id } = payload;

  switch (entity) {
    case 'patients': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({ queryKey: api.patients.keys.detail(id) });
        } else {
          void client.refetchQueries({
            queryKey: api.patients.keys.detail(id),
            type: 'active'
          });
        }
        void client.refetchQueries({
          queryKey: api.patients.keys.lists(),
          type: 'active'
        });
      } else {
        void client.refetchQueries({
          queryKey: api.patients.keys.all,
          type: 'active'
        });
      }

      return;
    }

    case 'visits': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({ queryKey: api.visits.keys.detail(id) });
        } else {
          client.invalidateQueries({
            queryKey: api.visits.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.visits.keys.lists());
      } else {
        client.invalidateQueries({
          queryKey: api.visits.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      return;
    }

    case 'treatment-plans': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({
            queryKey: api.treatmentPlans.keys.detail(id)
          });
        } else {
          client.invalidateQueries({
            queryKey: api.treatmentPlans.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.treatmentPlans.keys.lists());
      } else {
        client.invalidateQueries({
          queryKey: api.treatmentPlans.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      return;
    }

    case 'invoices': {
      if (id) {
        if (action === 'deleted') {
          removeInvoiceFromCaches(client, id);
        } else {
          void syncInvoiceFromServer(client, id);
        }
      } else {
        void client.refetchQueries({
          queryKey: api.invoices.keys.lists(),
          type: 'active'
        });
      }

      return;
    }

    case 'stock': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({ queryKey: api.stock.keys.detail(id) });
          client.removeQueries({
            queryKey: api.stock.keys.branchStockList(id)
          });
          removeStockItemFromListCaches(client, id);
        } else {
          void client
            .fetchQuery({
              ...api.stock.queryOptions.detail(id),
              staleTime: 0
            })
            .then((fresh) => {
              patchStockListsAndInfiniteFromDetail(client, fresh);
            });
          void client.fetchQuery({
            ...api.stock.queryOptions.branchStocks(id),
            staleTime: 0
          });
        }
      } else {
        void client.refetchQueries({
          queryKey: api.stock.keys.all,
          type: 'active'
        });
      }

      return;
    }

    case 'branches': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({ queryKey: api.branches.keys.detail(id) });
        } else {
          client.invalidateQueries({
            queryKey: api.branches.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.branches.keys.lists());
      } else {
        client.invalidateQueries({
          queryKey: api.branches.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      return;
    }

    case 'treatments': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({ queryKey: api.treatments.keys.detail(id) });
        } else {
          client.invalidateQueries({
            queryKey: api.treatments.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.treatments.keys.lists());
        client.invalidateQueries({
          queryKey: api.treatments.keys.summaries(),
          ...ACTIVE_REFETCH
        });
      } else {
        client.invalidateQueries({
          queryKey: api.treatments.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      return;
    }

    case 'dentists': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({ queryKey: api.dentists.keys.detail(id) });
        } else {
          client.invalidateQueries({
            queryKey: api.dentists.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.dentists.keys.lists());
        client.invalidateQueries({
          queryKey: api.dentists.keys.summaries(),
          ...ACTIVE_REFETCH
        });
        client.invalidateQueries({
          queryKey: api.dentists.keys.schedules(),
          ...ACTIVE_REFETCH
        });
      } else {
        client.invalidateQueries({
          queryKey: api.dentists.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      return;
    }

    case 'expenses': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({ queryKey: api.expenses.keys.detail(id) });
        } else {
          client.invalidateQueries({
            queryKey: api.expenses.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.expenses.keys.lists());
      } else {
        client.invalidateQueries({
          queryKey: api.expenses.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      return;
    }

    case 'allergies': {
      invalidateLists(client, api.allergies.keys.lists());
      client.invalidateQueries({
        queryKey: api.allergies.keys.patientAllergies(),
        ...ACTIVE_REFETCH
      });

      return;
    }

    case 'patient-attachments': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({
            queryKey: api.patientAttachments.keys.detail(id)
          });
        } else {
          client.invalidateQueries({
            queryKey: api.patientAttachments.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.patientAttachments.keys.lists());
      } else {
        client.invalidateQueries({
          queryKey: api.patientAttachments.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      return;
    }

    case 'exports': {
      if (!id) {
        return;
      }

      if (action === 'deleted') {
        client.removeQueries({ queryKey: api.exports.keys.detail(id) });
        invalidateLists(client, api.exports.keys.lists());
      } else {
        syncExportFromServer(client, id);
      }

      return;
    }

    case 'notifications': {
      invalidateLists(client, api.notifications.keys.lists());

      return;
    }

    case 'treasury': {
      client.invalidateQueries({
        queryKey: api.treasury.keys.all,
        ...ACTIVE_REFETCH
      });

      return;
    }

    case 'families': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({ queryKey: api.families.keys.detail(id) });
        } else {
          client.invalidateQueries({
            queryKey: api.families.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.families.keys.lists());
      } else {
        client.invalidateQueries({
          queryKey: api.families.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      return;
    }

    case 'prescription-templates': {
      if (id) {
        if (action === 'deleted') {
          client.removeQueries({
            queryKey: api.prescriptionTemplates.keys.detail(id)
          });
        } else {
          client.invalidateQueries({
            queryKey: api.prescriptionTemplates.keys.detail(id),
            ...ACTIVE_REFETCH
          });
        }
        invalidateLists(client, api.prescriptionTemplates.keys.lists());
      } else {
        client.invalidateQueries({
          queryKey: api.prescriptionTemplates.keys.all,
          ...ACTIVE_REFETCH
        });
      }

      break;
    }
  }
}

interface SSEHandlerDeps {
  queryClient: QueryClient;
  navigate: (opts: NavigateOptions) => void;
  t: TFunction;
  setHasNewNotification: (value: boolean) => void;
  flushDataInvalidationBatch: (item: SSEEventMap['data_invalidate']) => void;
  openAssignedVisit: (notification: NotificationResponse) => Promise<boolean>;
}

function handleNotificationEvent(
  deps: SSEHandlerDeps,
  notification: NotificationResponse
): void {
  addNotificationToCache(deps.queryClient, notification);
  deps.setHasNewNotification(true);

  if (notification.type === 'export_ready') {
    const metadata = notification.metadata as Record<
      string,
      string | number
    > | null;
    const exportId =
      typeof metadata?.exportId === 'string' ? metadata.exportId : null;
    const rowCount = parseNumericMetadataValue(metadata?.rowCount);
    const fileSizeBytes = parseNumericMetadataValue(metadata?.fileSizeBytes);

    if (exportId) {
      const finishedAt = new Date().toISOString();

      patchExportInCache(deps.queryClient, exportId, {
        status: 'completed',
        errorMessage: null,
        finishedAt,
        updatedAt: finishedAt,
        ...(typeof metadata?.fileName === 'string'
          ? { fileName: metadata.fileName }
          : {}),
        ...(rowCount !== null ? { rowCount } : {}),
        ...(fileSizeBytes !== null ? { fileSizeBytes } : {})
      });
    }
  }

  if (notification.type === 'visit_assigned') {
    const metadata = getVisitAssignedNotificationMetadata(notification);
    const visitId = metadata.visitId;
    if (visitId) {
      deps.queryClient.invalidateQueries({
        queryKey: api.visits.keys.detail(visitId),
        ...ACTIVE_REFETCH
      });
    }
    deps.queryClient.invalidateQueries({
      queryKey: api.visits.keys.lists(),
      ...ACTIVE_REFETCH
    });
    toast.info(deps.t('notifications.types.visitAssigned.title'), {
      description: deps.t('notifications.types.visitAssigned.description', {
        assignedBy: metadata.assignedBy ?? '',
        patientName: metadata.patientName ?? ''
      }),
      action: {
        label: deps.t('notifications.types.visitAssigned.action'),
        onClick: () => {
          void deps.openAssignedVisit(notification);
        }
      }
    });
  }

  if (notification.type === 'clinic_invited') {
    deps.queryClient.invalidateQueries({
      queryKey: api.clinics.keys.userInvitations
    });
    const meta = notification.metadata as Record<string, string> | null;
    toast.info(deps.t('notifications.types.clinicInvited.title'), {
      description: deps.t('notifications.types.clinicInvited.description', {
        inviterName: meta?.inviterName ?? '',
        organizationName: meta?.organizationName ?? ''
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

  return (queryClient.getQueryData(
    api.permissions.keys.my({ organizationId, userId })
  ) ?? null) as MyPermissionsResponse | null;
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
    deps.navigate({ to: '/', replace: true });
  }
}

function handleDataInvalidateEvent(
  deps: SSEHandlerDeps,
  data: SSEEventMap['data_invalidate']
): void {
  deps.flushDataInvalidationBatch(data);
}

function handleReconnectCatchUp(deps: SSEHandlerDeps): void {
  deps.queryClient.invalidateQueries({
    queryKey: api.permissions.keys.all,
    ...ACTIVE_REFETCH
  });
  deps.queryClient.invalidateQueries({
    queryKey: api.clinics.keys.active,
    ...ACTIVE_REFETCH
  });
  deps.queryClient.invalidateQueries({
    queryKey: api.notifications.keys.lists(),
    ...ACTIVE_REFETCH
  });
  deps.queryClient.invalidateQueries({
    queryKey: api.visits.keys.all,
    ...ACTIVE_REFETCH
  });
  void deps.queryClient.refetchQueries({
    queryKey: api.patients.keys.all,
    type: 'active'
  });
  deps.queryClient.invalidateQueries({
    queryKey: api.treatmentPlans.keys.all,
    ...ACTIVE_REFETCH
  });
  deps.queryClient.invalidateQueries({
    queryKey: api.exports.keys.lists(),
    ...ACTIVE_REFETCH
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
  const openAssignedVisitNotification = useOpenAssignedVisitNotification();

  const dataInvalidateBatcher = useBatcher(
    (items: SSEEventMap['data_invalidate'][]) => {
      for (const item of dedupeDataInvalidatePayloads(items)) {
        applyDataInvalidate(queryClient, item);
      }
    },
    {
      wait: 80,
      maxSize: 40
    },
    () => null
  );

  const depsRef = useRef<SSEHandlerDeps>({
    queryClient,
    navigate,
    t,
    setHasNewNotification,
    flushDataInvalidationBatch: (item: SSEEventMap['data_invalidate']) => {
      dataInvalidateBatcher.addItem(item);
    },
    openAssignedVisit: openAssignedVisitNotification
  });

  depsRef.current = {
    queryClient,
    navigate,
    t,
    setHasNewNotification,
    flushDataInvalidationBatch: (item: SSEEventMap['data_invalidate']) => {
      dataInvalidateBatcher.addItem(item);
    },
    openAssignedVisit: openAssignedVisitNotification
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
  }, [openAssignedVisitNotification, setConnectionStatus]);
}
