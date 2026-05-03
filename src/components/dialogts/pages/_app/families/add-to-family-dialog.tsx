import { useEffect, useLayoutEffect, useState } from 'react';
import { api } from '@/api';
import type { FamilyResponse } from '@/api/families/types';
import {
  CheckIcon,
  MagnifyingGlassIcon,
  UsersFourIcon,
  XIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { useDialog } from '@/components/dialogts/ui/dialog';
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
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import { cn } from '@/utils/common/cn';
import { handleApiError } from '@/utils/common/handle-api-error';

const FAMILY_PICKER_AVATAR_COLORS = [
  'bg-blue-500 text-white',
  'bg-emerald-500 text-white',
  'bg-violet-500 text-white',
  'bg-rose-500 text-white',
  'bg-amber-500 text-white',
  'bg-cyan-500 text-white',
  'bg-fuchsia-500 text-white',
  'bg-orange-500 text-white',
  'bg-teal-500 text-white',
  'bg-indigo-500 text-white'
] as const;

function pickRandomFamilyPickerAvatarColor(): string {
  const index = Math.floor(Math.random() * FAMILY_PICKER_AVATAR_COLORS.length);

  return FAMILY_PICKER_AVATAR_COLORS[index] ?? FAMILY_PICKER_AVATAR_COLORS[0];
}

interface AddToFamilyDialogProps {
  isOpen: boolean;
  openNonce: number;
  patientId: string;
  currentFamilyId?: string | null;
  onClose: () => void;
}

interface AddToFamilyDialogContentProps {
  search: string;
  onSearchChange: (value: string) => void;
  families: FamilyResponse[];
  isLoading: boolean;
  selectedId: string | null;
  isProcessing: boolean;
  onSelect: (family: FamilyResponse) => void;
  avatarFallbackColorClassName: string;
}

function AddToFamilyDialogContent(props: AddToFamilyDialogContentProps) {
  const { t } = useTranslation();
  const { isMobile } = useDialog();
  const searchInput = (
    <Input
      {...(isMobile ? { size: '3xl' as const, variant: 'ghost' as const } : {})}
      className="min-w-0"
      value={props.search}
      onChange={(e) => props.onSearchChange(e.target.value)}
      placeholder={t('families.dialog.searchPlaceholder')}
      prefixIcon={
        <MagnifyingGlassIcon
          className={isMobile ? 'size-5' : 'size-4.5'}
          weight="regular"
        />
      }
      suffixIcon={
        props.search ? (
          <IconButton
            variant="ghost"
            size={isMobile ? 'iconSm' : 'iconXs'}
            icon={XIcon}
            iconProps={{
              className: isMobile
                ? 'size-4 text-text-tertiary'
                : 'size-3.5 text-text-tertiary',
              weight: 'bold'
            }}
            tooltip={t('common.tooltips.clear')}
            onClick={() => props.onSearchChange('')}
          />
        ) : undefined
      }
    />
  );

  return (
    <div className="flex flex-col gap-y-3">
      {isMobile ? (
        searchInput
      ) : (
        <div className="shrink-0 px-4">{searchInput}</div>
      )}
      <div className="overflow-hidden px-4 pb-0">
        {props.isLoading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner color="primary" size="xs" removePadding />
          </div>
        ) : props.families.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UsersFourIcon className="size-5" weight="duotone" />
                </EmptyMedia>
                <EmptyTitle>
                  {props.search.trim()
                    ? t('common.dataTable.criteriaEmptyTitle')
                    : t('families.dialog.noFamilies')}
                </EmptyTitle>
                <EmptyDescription>
                  {props.search.trim()
                    ? t('common.dataTable.criteriaEmptyDescription')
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
            {props.families.map((family, index) => {
              const isSelected = props.selectedId === family.id;

              return (
                <button
                  key={family.id}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={props.isProcessing}
                  onClick={() => props.onSelect(family)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border border-border-default bg-background-base px-3 py-3 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    index > 0 && 'mt-3',
                    isSelected
                      ? 'border-primary/50 bg-secondary/35 ring-1 ring-primary/15'
                      : 'hover:bg-background-surface',
                    props.isProcessing
                      ? 'cursor-not-allowed opacity-60'
                      : 'cursor-pointer'
                  )}
                >
                  <Avatar size="md" className="shrink-0">
                    <AvatarFallback
                      size="md"
                      colorClassName={props.avatarFallbackColorClassName}
                    >
                      {getInitialsFromName(family.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <TruncateText className="text-sm font-medium text-text-primary">
                      {family.name}
                    </TruncateText>
                    {family.headPatientName && (
                      <TruncateText className="text-xs text-text-tertiary">
                        {family.headPatientName}
                      </TruncateText>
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
  );
}

export function AddToFamilyDialog(props: AddToFamilyDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [avatarFallbackColorClassName, setAvatarFallbackColorClassName] =
    useState(pickRandomFamilyPickerAvatarColor);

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

  useLayoutEffect(() => {
    if (!props.isOpen) return;
    setAvatarFallbackColorClassName(pickRandomFamilyPickerAvatarColor());
  }, [props.isOpen, props.openNonce]);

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
    const previousFamilyId =
      currentFamilyId && currentFamilyId !== selectedFamilyId
        ? currentFamilyId
        : null;

    try {
      setIsSaving(true);

      const [currentFamilyDetail, familyDetail] = await Promise.all([
        previousFamilyId
          ? queryClient.fetchQuery(
              api.families.queryOptions.detail(previousFamilyId)
            )
          : Promise.resolve(null),
        queryClient.fetchQuery(api.families.queryOptions.detail(selectedFamilyId))
      ]);

      const memberUpdates: Array<
        ReturnType<typeof manageMembersMutation.mutateAsync>
      > = [];

      if (previousFamilyId && currentFamilyDetail) {
        const remainingMemberIds = (currentFamilyDetail.members ?? [])
          .map((member) => member.id)
          .filter((memberId) => memberId !== props.patientId);

        const nextHeadPatientId =
          currentFamilyDetail.headPatientId &&
          remainingMemberIds.includes(currentFamilyDetail.headPatientId)
            ? currentFamilyDetail.headPatientId
            : (remainingMemberIds[0] ?? null);

        memberUpdates.push(
          manageMembersMutation.mutateAsync({
            familyId: previousFamilyId,
            body: {
              memberPatientIds: remainingMemberIds,
              headPatientId: nextHeadPatientId
            }
          })
        );
      }

      const updatedMemberIds = Array.from(
        new Set([
          props.patientId,
          ...(familyDetail.members ?? []).map((member) => member.id)
        ])
      );
      const nextHeadPatientId =
        updatedMemberIds.length === 1
          ? props.patientId
          : familyDetail.headPatientId;

      memberUpdates.push(
        manageMembersMutation.mutateAsync({
          familyId: selectedFamilyId,
          body: {
            memberPatientIds: updatedMemberIds,
            headPatientId: nextHeadPatientId
          }
        })
      );

      await Promise.all(memberUpdates);

      toast.success(
        t(
          currentFamilyId
            ? 'families.toast.memberUpdated'
            : 'families.toast.memberAdded'
        )
      );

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
      <AddToFamilyDialogContent
        search={search}
        onSearchChange={setSearch}
        families={families}
        isLoading={familiesQuery.isLoading}
        selectedId={selectedId}
        isProcessing={isProcessing}
        onSelect={handleSelect}
        avatarFallbackColorClassName={avatarFallbackColorClassName}
      />
    </DialogWrapper>
  );
}
