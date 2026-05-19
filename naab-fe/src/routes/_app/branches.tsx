import { branchesSearchSchema } from '@/schemas/routes/_app/branches';
import { createFileRoute } from '@tanstack/react-router';
import { BranchesPage } from '@/pages/_app/branches';

export const Route = createFileRoute('/_app/branches')({
  component: BranchesPage,
  validateSearch: branchesSearchSchema
});
