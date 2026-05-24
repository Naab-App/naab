import { getTrimmedName } from '@/utils/common/trimmed-string';

interface BranchLocationSource {
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  code?: string | null;
}

export function formatBranchLocation(
  branch: BranchLocationSource | undefined,
  noAddressLabel: string
): string {
  if (!branch) return noAddressLabel;

  const address = getTrimmedName(branch.address);
  if (address) return address;

  const locationLine = [
    branch.city,
    branch.state,
    branch.postalCode,
    branch.country
  ]
    .map(getTrimmedName)
    .filter((part): part is string => part !== null)
    .join(', ');

  if (locationLine) return locationLine;

  const code = getTrimmedName(branch.code);
  if (code && code.toUpperCase() !== 'MAIN') return code;

  return noAddressLabel;
}
