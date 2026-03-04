import { useEffect, useState } from 'react';
import { api } from '@/api';
import type { FamilyResponse } from '@/api/families/types';
import { patientsKeys } from '@/api/patients/keys';
import {
  CheckIcon,
  MagnifyingGlassIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  Avatar,
  AvatarFallback,
  getInitialsFromName
} from '@/components/ui/avatar';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/use-debounce';
import { cn } from '@/utils/common/cn';
import { handleApiError } from '@/utils/common/handle-api-error';

interface AddToFamilyDialogProps {
  isOpen: boolean;
  patientId: string;
  currentFamilyId?: string | null;
  onClose: () => void;
}

export function AddToFamilyDialog(props: AddToFamilyDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const debouncedSearch = useDebounce(search, SEARCH_INPUT_DEBOUNCE_MS);

  const familiesQuery = api.families.hooks.useGetFamilies(
    debouncedSearch ? { search: debouncedSearch } : undefined,
    { enabled: props.isOpen }
  );

  const manageMembersMutation = api.families.hooks.useManageFamilyMembers();

  const families = familiesQuery.data?.data ?? [];
  const isProcessing = manageMembersMutation.isPending || isSaving;

  const selectedFamily = families.find((f) => f.id === selectedId);
  const canSave =
    !!selectedFamily &&
    selectedFamily.id !== (props.currentFamilyId ?? null) &&
    !isProcessing;

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    setSelectedId(props.currentFamilyId ?? null);
  }, [props.currentFamilyId, props.isOpen]);

  useEffect(() => {
    if (!selectedId || familiesQuery.isLoading) return;
    const stillExists = families.some((family) => family.id === selectedId);
    if (!stillExists) {
      setSelectedId(null);
    }
  }, [families, familiesQuery.isLoading, selectedId]);

  const handleSelect = (family: FamilyResponse) => {
    if (isProcessing) return;
    setSelectedId(family.id === selectedId ? null : family.id);
  };

  const handleSave = async () => {
    if (!selectedFamily || !canSave) return;

    const selectedFamilyId = selectedFamily.id;
    const currentFamilyId = props.currentFamilyId ?? null;

    try {
      setIsSaving(true);

      if (currentFamilyId && currentFamilyId !== selectedFamilyId) {
        const currentFamilyDetail = await queryClient.fetchQuery(
          api.families.queryOptions.detail(currentFamilyId)
        );

        const remainingMemberIds = (currentFamilyDetail.members ?? [])
          .map((member) => member.id)
          .filter((memberId) => memberId !== props.patientId);

        const nextHeadPatientId =
          currentFamilyDetail.headPatientId &&
          remainingMemberIds.includes(currentFamilyDetail.headPatientId)
            ? currentFamilyDetail.headPatientId
            : (remainingMemberIds[0] ?? null);

        await manageMembersMutation.mutateAsync({
          familyId: currentFamilyId,
          body: {
            memberPatientIds: remainingMemberIds,
            headPatientId: nextHeadPatientId
          }
        });
      }

      const familyDetail = await queryClient.fetchQuery(
        api.families.queryOptions.detail(selectedFamilyId)
      );

      const updatedMemberIds = Array.from(
        new Set([
          ...(familyDetail.members ?? []).map((member) => member.id),
          props.patientId
        ])
      );
      const nextHeadPatientId =
        updatedMemberIds.length === 1
          ? props.patientId
          : familyDetail.headPatientId;

      await manageMembersMutation.mutateAsync({
        familyId: selectedFamilyId,
        body: {
          memberPatientIds: updatedMemberIds,
          headPatientId: nextHeadPatientId
        }
      });

      toast.success(
        t(
          currentFamilyId
            ? 'families.toast.memberUpdated'
            : 'families.toast.memberAdded'
        )
      );

      await queryClient.invalidateQueries({
        queryKey: patientsKeys.detail(props.patientId)
      });

      props.onClose();
      setSearch('');
      setSelectedId(null);
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      props.onClose();
      setSearch('');
      setSelectedId(null);
    }
  };

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={handleOpenChange}
      title={t('families.dialog.addToFamilyTitle')}
      icon={UsersFourIcon}
      maxWidth="md:max-w-[500px]"
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.saveChanges')}
      onConfirm={handleSave}
      confirmDisabled={!canSave}
    >
      <div className="flex flex-col gap-4 px-6">
        <div>
          <Input
            size="3xl"
            variant="ghost"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('families.dialog.searchPlaceholder')}
            prefixIcon={
              <MagnifyingGlassIcon className="size-5" weight="regular" />
            }
          />
        </div>
        <div className="overflow-hidden">
          {familiesQuery.isLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner color="primary" size="xs" removePadding />
            </div>
          ) : families.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <UsersFourIcon className="size-5" weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {search
                      ? t('families.dialog.noFamiliesFound')
                      : t('families.dialog.noFamilies')}
                  </EmptyTitle>
                  <EmptyDescription>
                    {search
                      ? t('families.dialog.noFamiliesFoundDescription')
                      : t('families.dialog.noFamiliesDescription')}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div
              className="max-h-64 overflow-y-auto overscroll-contain"
              onWheel={(e) => e.stopPropagation()}
            >
              {families.map((family, index) => {
                const isSelected = selectedId === family.id;

                return (
                  <button
                    key={family.id}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={isProcessing}
                    onClick={() => handleSelect(family)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl border border-border-default bg-background-base px-3 py-3 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                      index > 0 && 'mt-3',
                      isSelected
                        ? 'border-primary/50 bg-secondary/35 ring-1 ring-primary/15'
                        : 'hover:bg-background-surface',
                      isProcessing
                        ? 'cursor-not-allowed opacity-60'
                        : 'cursor-pointer'
                    )}
                  >
                    <Avatar size="md" className="shrink-0">
                      <AvatarFallback className="text-sm font-medium bg-primary text-primary-foreground">
                        {getInitialsFromName(family.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="min-w-0 truncate text-sm font-medium text-text-primary">
                        {family.name}
                      </span>
                      {family.headPatientName && (
                        <span className="truncate text-xs text-text-tertiary">
                          {family.headPatientName}
                        </span>
                      )}
                    </div>
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-full border transition-all',
                        isSelected
                          ? 'border-primary/25 bg-primary/10 text-primary'
                          : 'border-border-default bg-background-surface text-text-tertiary/40'
                      )}
                    >
                      <CheckIcon
                        className={cn(
                          'size-4 transition-all',
                          isSelected
                            ? 'scale-100 opacity-100'
                            : 'scale-75 opacity-0'
                        )}
                        weight="bold"
                      />
                    </span>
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
