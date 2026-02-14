import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute } from '@tanstack/react-router';
import { BranchesPage } from '@/pages/_app/branches';
import { loader } from '@/utils/pages/_app/branches';

export const Route = createFileRoute('/_app/branches')({
  loader,
  component: BranchesPage,
  validateSearch: branchesSearchSchema
});
