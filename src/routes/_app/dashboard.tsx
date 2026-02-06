import { api } from '@/api';
import type { DentistListResponse } from '@/api/dentists';
import type { StockItemListResponse } from '@/api/stock';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { dashboardSearchSchema } from '@/schemas/routes/_app/dashboard';
import { createFileRoute } from '@tanstack/react-router';

import { PERMISSIONS } from '@/constants/core/permissions';
import { DashboardPage } from '@/pages/_app/dashboard';
import { withRouteErrorHandling } from '@/utils/common';
import { prefetchIfAllowed } from '@/utils/core';

export const Route = createFileRoute('/_app/dashboard')({
  validateSearch: dashboardSearchSchema,
  loader: withRouteErrorHandling(async () => {
    const session = queryClient.getQueryData(api.auth.keys.getSession) as
      | Awaited<ReturnType<typeof api.auth.functions.getSession>>
      | undefined;
    const sessionData = session?.data?.session as
      | { activeOrganizationId?: string | null }
      | undefined;
    const organizationId = sessionData?.activeOrganizationId ?? null;
    const userId = session?.data?.user?.id ?? null;

    const permissionsData = await queryClient.ensureQueryData(
      api.permissions.queryOptions.my({
        organizationId: organizationId!,
        userId
      })
    );

    const [dentistsData, , , , , lowStockData, outOfStockData] =
      (await Promise.all([
        prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.DENTISTS_READ,
          api.dentists.queryOptions.list()
        ),
        prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.INVOICES_READ,
          api.dashboard.queryOptions.stats()
        ),
        prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.PATIENTS_READ,
          api.dashboard.queryOptions.popularTreatments()
        ),
        prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.INVOICES_READ,
          api.dashboard.queryOptions.cashFlow('weekly')
        ),
        prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.PATIENTS_READ,
          api.patients.queryOptions.list({ page: 1, limit: 10 })
        ),
        prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.STOCK_READ,
          api.stock.queryOptions.list({ status: 'low_stock', limit: 5 })
        ),
        prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.STOCK_READ,
          api.stock.queryOptions.list({ status: 'out_of_stock', limit: 5 })
        ),
        prefetchIfAllowed(
          permissionsData,
          PERMISSIONS.STOCK_READ,
          api.stock.queryOptions.list({ limit: 1 })
        )
      ])) as [
        DentistListResponse | undefined,
        unknown,
        unknown,
        unknown,
        unknown,
        StockItemListResponse | undefined,
        StockItemListResponse | undefined,
        unknown
      ];

    const myDentist = dentistsData?.data?.find((d) => d.userId === userId);

    if (myDentist) {
      await prefetchIfAllowed(
        permissionsData,
        PERMISSIONS.APPOINTMENTS_READ,
        api.appointments.queryOptions.byDate(new Date(), {
          excludeFinished: true,
          dentistId: myDentist.id
        })
      );
    }

    const lowStockItems = lowStockData?.data ?? [];
    const outOfStockItems = outOfStockData?.data ?? [];
    const criticalStockItems = [...outOfStockItems, ...lowStockItems].slice(
      0,
      5
    );

    if (criticalStockItems.length > 0) {
      await Promise.all(
        criticalStockItems.map((item) =>
          prefetchIfAllowed(
            permissionsData,
            PERMISSIONS.STOCK_READ,
            api.stock.queryOptions.branchStocks(item.id)
          )
        )
      );
    }
  }),
  component: DashboardPage
});
