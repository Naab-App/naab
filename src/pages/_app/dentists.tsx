import { getRouteApi } from '@tanstack/react-router';

import { PageLayout } from '@/components/common/page-layout';
import { DentistsTable } from '@/components/pages/_app/dentists';
import { useDentists } from '@/hooks/pages/_app/dentists';

const routeApi = getRouteApi('/_app/dentists');

export function DentistsPage() {
  const loaderData = routeApi.useLoaderData();
  const dentists = useDentists(loaderData);
  const dentistsTableProps = { dentists };

  return (
    <PageLayout>
      <DentistsTable props={dentistsTableProps} />
    </PageLayout>
  );
}

