import { useState } from 'react';
import { api } from '@/api';
import type { FamilyResponse } from '@/api/families/types';
import {
  CheckIcon,
  MagnifyingGlassIcon,
  UsersFourIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { keepPreviousData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  Avatar,
  AvatarFallback,
  getInitialsFromName
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
  onClose: () => void;
}

export function AddToFamilyDialog(props: AddToFamilyDialogProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, SEARCH_INPUT_DEBOUNCE_MS);

  const familiesQuery = api.families.hooks.useGetFamilies(
    debouncedSearch ? { search: debouncedSearch } : undefined,
    { enabled: props.isOpen, placeholderData: keepPreviousData }
  );

  const manageMembersMutation = api.families.hooks.useManageFamilyMembers();

  const families = familiesQuery.data?.data ?? [];
  const isProcessing = manageMembersMutation.isPending;

  const selectedFamily = families.find((f) => f.id === selectedId);
  const isSelectedAlreadyMember = selectedFamily
    ? (selectedFamily.members ?? []).some((m) => m.id === props.patientId)
    : false;
  const canSave =
    selectedId !== null && !isSelectedAlreadyMember && !isProcessing;

  const handleSelect = (family: FamilyResponse) => {
    if (isProcessing) return;

    const existingMemberIds = (family.members ?? []).map((m) => m.id);
    if (existingMemberIds.includes(props.patientId)) return;

    setSelectedId(family.id === selectedId ? null : family.id);
  };

  const handleSave = () => {
    if (!selectedFamily || !canSave) return;

    const existingMemberIds = (selectedFamily.members ?? []).map((m) => m.id);
    const updatedMemberIds = [...existingMemberIds, props.patientId];

    props.onClose();
    setSearch('');
    setSelectedId(null);

    manageMembersMutation.mutate(
      {
        familyId: selectedFamily.id,
        body: {
          memberPatientIds: updatedMemberIds,
          headPatientId: selectedFamily.headPatientId
        }
      },
      {
        onSuccess: () => {
          toast.success(t('families.toast.memberAdded'));
        },
        onError: (error) => {
          handleApiError(error);
        }
      }
    );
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
      maxWidth="sm:max-w-[500px]"
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.save')}
      onConfirm={handleSave}
      confirmDisabled={!canSave}
    >
      <div className="flex flex-col gap-4 px-6">
        <div>
          <Input
            size="lg"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('families.dialog.searchPlaceholder')}
            prefixIcon={
              <MagnifyingGlassIcon className="size-4.5" weight="regular" />
            }
          />
        </div>
        <div className="border border-border-default rounded-xl overflow-hidden">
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
              {families.map((family) => {
                const isSelected = selectedId === family.id;
                const existingMemberIds = (family.members ?? []).map(
                  (m) => m.id
                );
                const isAlreadyMember = existingMemberIds.includes(
                  props.patientId
                );

                return (
                  <button
                    key={family.id}
                    type="button"
                    disabled={isProcessing || isAlreadyMember}
                    onClick={() => handleSelect(family)}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-3 text-start transition-colors cursor-pointer border-b border-border-default last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                      isAlreadyMember
                        ? 'cursor-default opacity-60 bg-transparent'
                        : isSelected
                          ? 'bg-secondary/40 ring-1 ring-primary/20 ring-inset'
                          : 'hover:bg-secondary/30',
                      isProcessing &&
                        !isSelected &&
                        !isAlreadyMember &&
                        'opacity-50 cursor-default'
                    )}
                  >
                    <Avatar size="md" className="shrink-0">
                      <AvatarFallback className="text-sm font-medium bg-primary text-primary-foreground">
                        {getInitialsFromName(family.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span
                        className={cn(
                          'text-sm font-medium truncate',
                          isAlreadyMember
                            ? 'text-text-secondary'
                            : 'text-text-primary'
                        )}
                      >
                        {family.name}
                      </span>
                      {family.headPatientName && (
                        <span className="text-xs text-text-tertiary truncate">
                          {family.headPatientName}
                        </span>
                      )}
                    </div>
                    {isAlreadyMember ? (
                      <Badge
                        variant="outline"
                        className="shrink-0 text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800"
                      >
                        {t('families.dialog.alreadyMember')}
                      </Badge>
                    ) : isSelected ? (
                      <CheckIcon
                        className="size-4 shrink-0 text-primary"
                        weight="bold"
                      />
                    ) : (
                      <span className="text-xs text-text-tertiary shrink-0 tabular-nums">
                        <UsersIcon
                          className="size-3.5 inline-block me-1 align-[-2px]"
                          weight="regular"
                        />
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
