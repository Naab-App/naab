import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { branchFunctions } from '@/lib/convex/client-functions';
import { toPatientListRequestArgs } from '@/lib/convex/data/patients';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import {
  type CreateVisitDialogOpenOptions,
  useDialogsStore
} from '@/stores/dialogs/store';

interface VisitValidationContext {
  canCreateVisit?: boolean;
}

type PrerequisiteCheck = 'ok' | 'empty' | 'failed';
type PrerequisiteToast = readonly [key: string, defaultValue: string];

const createVisitPrerequisites = [
  {
    load: () =>
      convexClient!.query(
        convexApi.patients.list,
        toPatientListRequestArgs({ page: 1, limit: 20 })
      ),
    empty: [
      'patientDetail.createVisitDialog.noPatientsToast',
      'You currently do not have any patients.'
    ],
    failed: [
      'patientDetail.createVisitDialog.patientsLoadFailedToast',
      "Couldn't load patients. Please try again."
    ]
  },
  {
    load: () =>
      branchFunctions.getBranches({
        page: 1,
        limit: 100,
        isActive: true as const
      }),
    empty: [
      'patientDetail.createVisitDialog.noBranchesToast',
      'No active branches available. Please add a branch first.'
    ],
    failed: [
      'patientDetail.createVisitDialog.branchesLoadFailedToast',
      "Couldn't load branches. Please try again."
    ]
  }
] as const;

function closeCreateVisitIfCurrentPayload(
  options?: CreateVisitDialogOpenOptions
) {
  const dialogsStore = useDialogsStore.getState();
  if (dialogsStore.getData('createVisit') === options) {
    dialogsStore.close('createVisit');
  }
}

async function validateListPrerequisite(
  t: TFunction,
  options: CreateVisitDialogOpenOptions | undefined,
  load: () => Promise<{ data: unknown[] }>,
  empty: PrerequisiteToast,
  failed: PrerequisiteToast
): Promise<boolean> {
  let check: PrerequisiteCheck;
  try {
    const { data } = await load();
    check = data.length > 0 ? 'ok' : 'empty';
  } catch {
    check = 'failed';
  }

  if (check === 'ok') {
    return true;
  }

  closeCreateVisitIfCurrentPayload(options);
  const [key, defaultValue] = check === 'empty' ? empty : failed;
  (check === 'empty' ? toast.info : toast.error)(t(key, defaultValue));

  return false;
}

export function openCreateVisitDialog(
  options?: CreateVisitDialogOpenOptions,
  validation?: VisitValidationContext
): boolean {
  if (validation?.canCreateVisit === false) {
    return false;
  }

  if (!convexClient) {
    return false;
  }

  useDialogsStore.getState().open('createVisit', options);

  return true;
}

export async function validateOpenedCreateVisitDialog(
  t: TFunction,
  options?: CreateVisitDialogOpenOptions
): Promise<boolean> {
  if (!convexClient) {
    return false;
  }

  if (!useDialogsStore.getState().isOpen('createVisit')) {
    return false;
  }

  for (const prerequisite of createVisitPrerequisites) {
    const isReady = await validateListPrerequisite(
      t,
      options,
      prerequisite.load,
      prerequisite.empty,
      prerequisite.failed
    );
    if (!isReady) {
      return false;
    }
  }

  return true;
}

export async function openCreateVisitWithValidation(
  t: TFunction,
  options?: CreateVisitDialogOpenOptions,
  validation?: VisitValidationContext
): Promise<boolean> {
  if (validation?.canCreateVisit === false) {
    toast.error(
      t(
        'patientDetail.createVisitDialog.noPermissionToast',
        "You don't have permission to create visits."
      )
    );

    return false;
  }

  const opened = openCreateVisitDialog(options, validation);
  if (!opened) {
    return false;
  }

  return validateOpenedCreateVisitDialog(t, options);
}
