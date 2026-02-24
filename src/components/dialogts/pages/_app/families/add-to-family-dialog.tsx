import { useState } from 'react';
import { SpinnerGapIcon, UsersFourIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { api } from '@/api';
import type { FamilyResponse } from '@/api/families/types';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common/cn';
import { handleApiError } from '@/utils/common/handle-api-error';

interface AddToFamilyDialogProps {
  isOpen: boolean;
  patientId: string;
  onClose: () => void;
}

export function AddToFamilyDialog(props: AddToFamilyDialogProps) {
  const { t } = useTranslation();
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(null);

  const familiesQuery = api.families.hooks.useGetFamilies(undefined, {
    enabled: props.isOpen
  });

  const manageMembersMutation = api.families.hooks.useManageFamilyMembers();

  const families = familiesQuery.data?.data ?? [];

  const handleConfirm = () => {
    if (!selectedFamilyId) return;

    const family = families.find((f) => f.id === selectedFamilyId);
    if (!family) return;

    const existingMemberIds = (family.members ?? []).map((m) => m.id);
    const updatedMemberIds = existingMemberIds.includes(props.patientId)
      ? existingMemberIds
      : [...existingMemberIds, props.patientId];

    manageMembersMutation.mutate(
      {
        familyId: selectedFamilyId,
        body: {
          memberPatientIds: updatedMemberIds,
          headPatientId: family.headPatientId
        }
      },
      {
        onSuccess: () => {
          toast.success(t('families.toast.memberAdded'));
          props.onClose();
          setSelectedFamilyId(null);
        },
        onError: (error) => handleApiError(error)
      }
    );
  };

  const handleOpenChange = () => {
    props.onClose();
    setSelectedFamilyId(null);
  };

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={handleOpenChange}
      title={t('families.dialog.addToFamilyTitle')}
      description={t('families.dialog.addToFamilyDescription')}
      icon={UsersFourIcon}
      isLoading={manageMembersMutation.isPending}
      hideFooter
      maxWidth="md:max-w-[460px]"
    >
      <div className="px-6 flex flex-col gap-3">
        {familiesQuery.isLoading ? (
          <div className="flex items-center justify-center py-8">
            <SpinnerGapIcon
              size={24}
              className="animate-spin text-text-tertiary"
            />
          </div>
        ) : families.length === 0 ? (
          <p className="text-sm text-text-tertiary py-4 text-center">
            {t('families.dialog.noFamilies')}
          </p>
        ) : (
          families.map((family) => (
            <FamilySelectionCard
              key={family.id}
              family={family}
              isSelected={selectedFamilyId === family.id}
              onSelect={() => setSelectedFamilyId(family.id)}
            />
          ))
        )}
      </div>
      <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
        <DialogCancelButton
          layout="dialogAction"
          disabled={manageMembersMutation.isPending}
        >
          {t('common.cancel')}
        </DialogCancelButton>
        <Button
          variant="primary"
          layout="dialogAction"
          disabled={!selectedFamilyId || manageMembersMutation.isPending}
          onClick={handleConfirm}
        >
          {t('common.save')}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}

interface FamilySelectionCardProps {
  family: FamilyResponse;
  isSelected: boolean;
  onSelect: () => void;
}

function FamilySelectionCard(props: FamilySelectionCardProps) {
  return (
    <button
      type="button"
      onClick={props.onSelect}
      className={cn(
        'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-start transition-colors',
        props.isSelected
          ? 'border-border-brand bg-background-brand-subtle'
          : 'border-border-subtle bg-background-surface hover:border-border-default'
      )}
    >
      <UsersFourIcon
        size={20}
        weight="duotone"
        className={cn(
          'shrink-0',
          props.isSelected ? 'text-text-brand' : 'text-text-tertiary'
        )}
      />
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-sm font-medium text-text-primary truncate">
          {props.family.name}
        </span>
        {props.family.headPatientName && (
          <span className="text-xs text-text-secondary truncate">
            {props.family.headPatientName}
          </span>
        )}
      </div>
      <span className="ms-auto text-xs text-text-tertiary shrink-0">
        {props.family.memberCount}
      </span>
    </button>
  );
}
