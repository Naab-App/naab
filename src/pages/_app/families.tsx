import { FamiliesDialogs } from '@/components/dialogts/pages/_app/families/families-dialog/families-dialogs';
import { FamiliesTable } from '@/components/pages/_app/families/families-table';
import { useFamiliesPage } from '@/hooks/pages/_app/families-page';

export function FamiliesPage() {
  const familiesPage = useFamiliesPage();

  return (
    <>
      <FamiliesTable {...familiesPage} />
      <FamiliesDialogs familiesPage={familiesPage} />
    </>
  );
}
