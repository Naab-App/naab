import { useCallback, useState } from 'react';

import { api } from '@/api';
import type { PrescriptionTemplateListFilters } from '@/api/prescription-templates/types';
import { PrescriptionsTable } from '@/components/pages/_app/prescriptions';
import { usePrescriptionTemplates } from '@/hooks/pages/_app/prescriptions';

export function PrescriptionsPage() {
  const [search, setSearch] = useState('');

  const queryParams: PrescriptionTemplateListFilters = { limit: 100 };

  const templatesQuery =
    api.prescriptionTemplates.hooks.useGetTemplates(queryParams);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const prescriptionTemplates = usePrescriptionTemplates({
    templatesData: templatesQuery.data?.data ?? [],
    isFetching: templatesQuery.isFetching,
    onSearchChange: handleSearchChange,
    search
  });

  return <PrescriptionsTable prescriptionTemplates={prescriptionTemplates} />;
}
