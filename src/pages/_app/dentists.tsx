import { useQuery } from '@tanstack/react-query';

import { dentistsListQueryOptions } from '@/api/dentists';
import { PageLayout } from '@/components/common/page-layout';
import { DentistsTable } from '@/components/pages/_app/dentists';
import { useDentists } from '@/hooks/pages/_app/dentists';

export function DentistsPage() {
  const { data: dentistsData } = useQuery(dentistsListQueryOptions());
  const dentists = useDentists({ dentistsData: dentistsData ?? [] });
  return (
    <PageLayout>
      <DentistsTable dentists={dentists} />
    </PageLayout>
  );
}

