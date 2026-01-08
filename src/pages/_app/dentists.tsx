import { useQuery } from '@tanstack/react-query';

import { dentistsListQueryOptions } from '@/api/dentists';
import { PageLayout } from '@/components/common/page-layout';
import { DentistsTable } from '@/components/pages/_app/dentists';
import { useDentists } from '@/hooks/pages/_app/dentists';

export function DentistsPage() {
  // Data is guaranteed to be in cache from route loader
  const { data: dentistsData } = useQuery(dentistsListQueryOptions());
  const dentists = useDentists({ dentistsData: dentistsData ?? [] });
  const dentistsTableProps = { dentists };

  return (
    <PageLayout>
      <DentistsTable props={dentistsTableProps} />
    </PageLayout>
  );
}

