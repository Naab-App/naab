import { useEffect, useState } from 'react';
import { getFamily } from '@/lib/convex/client-functions';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type { FamilyListItem } from '@/lib/convex/data/families/types';
import { applyOptimisticPatientFamilyUpdate } from '@/lib/convex/data/patients/optimistics';
import type { PatientFamilySummary } from '@/lib/convex/data/patients/types';
import { handleAppError } from '@/lib/errors';
import { CheckIcon, UsersFourIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DialogWrapper,
  useDialog
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  Avatar,
  AvatarFallback,
  getInitialsFromName
} from '@/components/ui/avatar';
import { Combobox } from '@/components/ui/combobox';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import { cn } from '@/utils/common/cn';

interface AddToFamilyDialogProps {
  isOpen: boolean;
  patientId: string;
  currentFamilyId?: string | null;
  onClose: () => void;
}

interface AddToFamilyDialogContentProps {
  search: string;
  onSearchChange: (value: string) => void;
  families: FamilyListItem[];
  isLoading: boolean;
  selectedId: string | null;
  isProcessing: boolean;
  onSelect: (family: FamilyListItem) => void;
}

const ADD_TO_FAMILY_VISIBLE_ROW_LIMIT = 3;
const ADD_TO_FAMILY_EMPTY_LIST_HEIGHT_CLASS_NAME = 'h-[152px]';
const ADD_TO_FAMILY_LIST_MAX_VIEWPORT_CLASS_NAME = 'h-[222px]';

function getAddToFamilyListHeightClassName(
  familyCount: number,
  isLoading: boolean
) {
  if (isLoading) {
    return ADD_TO_FAMILY_LIST_MAX_VIEWPORT_CLASS_NAME;
  }

  if (familyCount <= 0) {
    return ADD_TO_FAMILY_EMPTY_LIST_HEIGHT_CLASS_NAME;
  }

  const visibleRowCount = Math.min(
    familyCount,
    ADD_TO_FAMILY_VISIBLE_ROW_LIMIT
  );

  switch (visibleRowCount) {
    case 1:
      return 'h-[66px]';
    case 2:
      return 'h-[144px]';
    default:
      return ADD_TO_FAMILY_LIST_MAX_VIEWPORT_CLASS_NAME;
  }
}

function AddToFamilyDialogContent(props: AddToFamilyDialogContentProps) {
  const { t } = useTranslation();
  const { isMobile } = useDialog();
  const listHeightClassName = getAddToFamilyListHeightClassName(
    props.families.length,
    props.isLoading
  );

  return (
    <div className="flex flex-col gap-y-3">
      <Combobox
        mode="inline"
        items={props.families}
        selectedValues={props.selectedId ? [props.selectedId] : []}
        onItemSelect={props.onSelect}
        closeOnSelect={false}
        getItemValue={(family) => family.id}
        getItemLabel={(family) => family.name}
        getItemSearchValue={(family) =>
          `${family.name} ${family.headPatientName ?? ''}`
        }
        getItemDisabled={() => props.isProcessing}
        filterItems={false}
        isLoading={props.isLoading}
        showHighlightSlab={false}
        className="min-h-0"
        panelClassName="gap-y-3"
        listClassName={cn(
          'max-h-[222px] flex-none overflow-x-hidden overflow-y-auto overscroll-contain p-0 px-4 pb-0 pt-0 flex flex-col gap-3 transition-none',
          listHeightClassName
        )}
        itemClassName="rounded-xl border border-border-default bg-background-base px-3 py-3 gap-3 text-start transition-[border-color,background-color,box-shadow,color] data-[selected=true]:border-primary/50 data-[selected=true]:bg-secondary/35 data-[selected=true]:ring-1 data-[selected=true]:ring-primary/15"
        motionKey="add-to-family-highlight"
        search={{
          value: props.search,
          onValueChange: props.onSearchChange,
          placeholder: t('families.dialog.searchPlaceholder'),
          autoFocus: false,
          showClearButton: true,
          clearLabel: t('common.tooltips.clear'),
          containerClassName: cn(
            'rounded-lg border border-border-default bg-background-base',
            isMobile ? 'mx-0' : 'mx-4'
          )
        }}
        renderLoading={() => (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner color="primary" size="xs" removePadding />
          </div>
        )}
        renderEmpty={() => (
          <div className="flex items-center justify-center py-8 px-4">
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
        )}
        renderOption={(family, ctx) => (
          <>
            <Avatar size="md" className="shrink-0">
              <AvatarFallback
                size="md"
                colorClassName="text-white"
                style={{ backgroundColor: family.color }}
              >
                {getInitialsFromName(family.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <TruncateText className="w-full text-sm font-medium text-text-primary">
                {family.name}
              </TruncateText>
              {family.headPatientName && (
                <TruncateText className="w-full text-xs text-text-tertiary">
                  {family.headPatientName}
                </TruncateText>
              )}
            </div>
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-lg border transition-all',
                ctx.selected
                  ? 'border-primary/25 bg-primary/10 text-primary'
                  : 'border-border-default bg-background-surface text-text-tertiary/40'
              )}
            >
              <CheckIcon
                className={cn(
                  'size-4 transition-all',
                  ctx.selected ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
                )}
                weight="bold"
              />
            </span>
          </>
        )}
      />
    </div>
  );
}

const ADD_TO_FAMILY_LIST_LIMIT = 100;

export function AddToFamilyDialog(props: AddToFamilyDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const debouncedSearch = useDebounce(search, SEARCH_INPUT_DEBOUNCE_MS);
  const listArgs = {
    page: 1,
    limit: ADD_TO_FAMILY_LIST_LIMIT,
    search: debouncedSearch || undefined
  };
  const familiesLive = familiesHooks.useGetFamilies(listArgs, {
    enabled: props.isOpen
  });
  const manageMembers = familiesHooks.useManageFamilyMembers();

  const families = familiesLive.data?.data ?? [];
  const isFamiliesListLoading = props.isOpen && familiesLive.isLoading;
  const isProcessing = isSaving || manageMembers.isPending;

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
    if (!selectedId || isFamiliesListLoading) return;
    const stillExists = families.some((family) => family.id === selectedId);
    if (!stillExists) {
      setSelectedId(null);
    }
  }, [families, isFamiliesListLoading, selectedId]);

  const handleSelect = (family: FamilyListItem) => {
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
    let rollbackPatientFamilyUpdate: (() => void) | null = null;

    try {
      setIsSaving(true);
      rollbackPatientFamilyUpdate = applyOptimisticPatientFamilyUpdate(
        queryClient,
        props.patientId,
        {
          id: selectedFamilyId,
          name: selectedFamily.name
        } as PatientFamilySummary
      );

      const [currentFamilyDetail, familyDetail] = await Promise.all([
        previousFamilyId ? getFamily(previousFamilyId) : Promise.resolve(null),
        getFamily(selectedFamilyId)
      ]);

      const memberUpdates: Array<ReturnType<typeof manageMembers.mutateAsync>> =
        [];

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
          manageMembers.mutateAsync({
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
        manageMembers.mutateAsync({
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
      rollbackPatientFamilyUpdate?.();
      handleAppError(error);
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
      allowContentOverflow
      disableAnimations
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.saveChanges')}
      onConfirm={handleSave}
      confirmDisabled={!canSave}
    >
      <AddToFamilyDialogContent
        search={search}
        onSearchChange={setSearch}
        families={families}
        isLoading={isFamiliesListLoading}
        selectedId={selectedId}
        isProcessing={isProcessing}
        onSelect={handleSelect}
      />
    </DialogWrapper>
  );
}
