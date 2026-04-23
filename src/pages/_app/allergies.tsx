import { AllergiesTable } from '@/components/pages/_app/allergies/allergies-table';
import { useAllergiesPage } from '@/hooks/pages/_app/allergies-page';

export function AllergiesPage() {
  const allergiesPage = useAllergiesPage();

  return <AllergiesTable {...allergiesPage} />;
}
