import { useState } from 'react';
import {
  CheckCircleIcon,
  MagnifyingGlassIcon,
  UsersIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { keepPreviousData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { api } from '@/api';
import type { FamilyResponse } from '@/api/families/types';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import {
  Avatar,
  AvatarFallback,
  getInitialsFromName
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useDebounce } from '@/hooks/common/use-debounce';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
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
  const canSave = selectedId !== null && !isSelectedAlreadyMember && !isProcessing;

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
          props.onClose();
          setSearch('');
          setSelectedId(null);
        },
        onError: (error) => {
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
        <div className="flex-1 min-h-0 overflow-y-auto px-6">
          {familiesQuery.isLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner color="primary" size="xs" removePadding />
            </div>
          ) : families.length === 0 ? (
            <div className="flex items-center justify-center py-4">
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
            <div className="flex flex-col gap-1.5">
              {families.map((family) => {
                const isSelected = selectedId === family.id;
                const existingMemberIds = (family.members ?? []).map((m) => m.id);
                const isAlreadyMember = existingMemberIds.includes(props.patientId);

                return (
                  <button
                    key={family.id}
                    type="button"
                    disabled={isProcessing || isAlreadyMember}
                    onClick={() => handleSelect(family)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border px-3.5 py-3 text-start transition-all cursor-pointer',
                      isAlreadyMember
                        ? 'border-border cursor-default opacity-60'
                        : isSelected
                          ? 'border-primary/30 bg-primary/5 ring-1 ring-primary/20'
                          : 'border-border-default hover:bg-background-surface active:bg-background-elevated',
                      isProcessing && !isSelected && !isAlreadyMember && 'opacity-50 cursor-default'
                    )}
                  >
                    <Avatar size="sm" className="shrink-0">
                      <AvatarFallback
                        className={cn(
                          'text-xs font-medium',
                          isSelected
                            ? 'bg-primary/10 text-primary'
                            : 'bg-primary text-primary-foreground'
                        )}
                      >
                        {getInitialsFromName(family.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span className={cn(
                        'text-sm font-medium truncate',
                        isAlreadyMember ? 'text-text-secondary' : 'text-text-primary'
                      )}>
                        {family.name}
                      </span>
                      {family.headPatientName && (
                        <span className="text-xs text-text-tertiary truncate">
                          {family.headPatientName}
                        </span>
                      )}
                    </div>
                    {isAlreadyMember ? (
                      <Badge variant="outline" className="shrink-0 text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800">
                        {t('families.dialog.alreadyMember')}
                      </Badge>
                    ) : (
                      <span className="text-xs text-text-tertiary shrink-0 tabular-nums">
                        <UsersIcon className="size-3.5 inline-block me-1 align-[-2px]" weight="regular" />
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
      <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
        <DialogCancelButton layout="dialogAction" disabled={isProcessing}>
          {t('common.cancel')}
        </DialogCancelButton>
        <Button
          variant="primary"
          layout="dialogAction"
          disabled={!canSave}
          loading={isProcessing}
          onClick={handleSave}
        >
          {t('common.save')}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}
