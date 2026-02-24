import { useState } from 'react';
import {
  MagnifyingGlassIcon,
  SpinnerGapIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { api } from '@/api';
import type { FamilyResponse } from '@/api/families/types';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/common/cn';
import { handleApiError } from '@/utils/common/handle-api-error';

interface AddToFamilyDialogProps {
  isOpen: boolean;
  patientId: string;
  onClose: () => void;
}

export function AddToFamilyDialog(props: AddToFamilyDialogProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const familiesQuery = api.families.hooks.useGetFamilies(
    search ? { search } : undefined,
    { enabled: props.isOpen }
  );

  const manageMembersMutation = api.families.hooks.useManageFamilyMembers();

  const families = familiesQuery.data?.data ?? [];
  const isProcessing = manageMembersMutation.isPending;

  const handleSelect = (family: FamilyResponse) => {
    if (isProcessing) return;
    setSelectedId(family.id);

    const existingMemberIds = (family.members ?? []).map((m) => m.id);
    const updatedMemberIds = existingMemberIds.includes(props.patientId)
      ? existingMemberIds
      : [...existingMemberIds, props.patientId];

    manageMembersMutation.mutate(
      {
        familyId: family.id,
        body: {
          memberPatientIds: updatedMemberIds,
          headPatientId: family.headPatientId
        }
      },
      {
        onSuccess: () => {
          toast.success(t('families.toast.memberAdded'));
          props.onClose();
          setSearch('');
          setSelectedId(null);
        },
        onError: (error) => {
          setSelectedId(null);
          handleApiError(error);
        }
      }
    );
  };

  const handleOpenChange = () => {
    props.onClose();
    setSearch('');
    setSelectedId(null);
  };

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={handleOpenChange}
      title={t('families.dialog.addToFamilyTitle')}
      icon={UsersFourIcon}
      isLoading={isProcessing}
      hideFooter
      maxWidth="md:max-w-[460px]"
    >
      <div className="flex flex-col gap-3 max-h-[60vh]">
        <div className="px-6 shrink-0">
          <Input
            size="md"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('families.dialog.searchPlaceholder')}
            prefixIcon={
              <MagnifyingGlassIcon className="size-4.5" weight="regular" />
            }
          />
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-6">
          {familiesQuery.isLoading ? (
            <div className="flex items-center justify-center py-8">
              <SpinnerGapIcon
                size={24}
                className="animate-spin text-text-tertiary"
              />
            </div>
          ) : families.length === 0 ? (
            <p className="text-sm text-text-tertiary py-4 text-center">
              {search
                ? t('families.dialog.noFamiliesFound')
                : t('families.dialog.noFamilies')}
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {families.map((family) => {
                const isSelected = selectedId === family.id;

                return (
                  <button
                    key={family.id}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleSelect(family)}
                    className={cn(
                      'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-start transition-colors',
                      isSelected
                        ? 'border-border-brand bg-background-brand-subtle'
                        : 'border-border-subtle bg-background-surface hover:border-border-default hover:bg-secondary/30',
                      isProcessing && !isSelected && 'opacity-50 cursor-default'
                    )}
                  >
                    <UsersFourIcon
                      size={20}
                      weight="duotone"
                      className={cn(
                        'shrink-0',
                        isSelected ? 'text-text-brand' : 'text-text-tertiary'
                      )}
                    />
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span className="text-sm font-medium text-text-primary truncate">
                        {family.name}
                      </span>
                      {family.headPatientName && (
                        <span className="text-xs text-text-secondary truncate">
                          {family.headPatientName}
                        </span>
                      )}
                    </div>
                    {isSelected && isProcessing ? (
                      <SpinnerGapIcon
                        size={16}
                        className="shrink-0 animate-spin text-text-brand"
                      />
                    ) : (
                      <span className="text-xs text-text-tertiary shrink-0">
                        {family.memberCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DialogWrapper>
  );
}
