import { AllergiesDialogs } from '@/components/dialogts/pages/_app/allergies/allergies-dialog/allergies-dialogs';
import { AllergiesTable } from '@/components/pages/_app/allergies/allergies-table';
import { useAllergiesPage } from '@/hooks/pages/_app/allergies-page';

export function AllergiesPage() {
  const allergiesPage = useAllergiesPage();

  return (
    <>
      <AllergiesTable {...allergiesPage} />
      <AllergiesDialogs allergiesPage={allergiesPage} />
    </>
  );
}
