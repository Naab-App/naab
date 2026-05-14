import {
  type CSSProperties,
  type UIEventHandler,
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';
import type { FamilyCandidatePatient } from '@/@types/pages/_app/families/family-details-dialog';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type { PatientListResponse } from '@/lib/convex/data/patients/types';
import { handleAppError, handleConvexError } from '@/lib/errors';
import {
  CheckIcon,
  MagnifyingGlassIcon,
  SpinnerIcon,
  UserCircleIcon,
  UsersFourIcon,
  XIcon
} from '@phosphor-icons/react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { UserAvatar } from '@/components/ui/avatar';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useDebounce } from '@/hooks/common/debounce';
import { usePermissions } from '@/hooks/common/permissions';
import { FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE } from '@/hooks/pages/_app/families/family-assign-members-dialog-prefetch';
import { cn } from '@/utils/common/cn';

interface FamilyDetailsDialogProps {
  isOpen: boolean;
  familyId: string | null;
  onClose: () => void;
}

const LOAD_MORE_SCROLL_THRESHOLD_PX = 160;
const LOAD_MORE_ROW_THRESHOLD = 6;

function getSelectedPatientRowRadiusClassName(args: {
  isSelected: boolean;
  isPreviousSelected: boolean;
  isNextSelected: boolean;
}) {
  if (!args.isSelected) {
    return 'rounded-lg';
  }

  if (args.isPreviousSelected && args.isNextSelected) {
    return 'rounded-none';
  }

  if (args.isPreviousSelected) {
    return 'rounded-t-none rounded-b-lg';
  }

  if (args.isNextSelected) {
    return 'rounded-t-lg rounded-b-none';
  }

  return 'rounded-lg';
}

export function FamilyDetailsDialog(props: FamilyDetailsDialogProps) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const isPermissionsLoading = props.isOpen && !permissions.isPermissionsReady;
  const canManageMembers =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_MANAGE_MEMBERS);

  const [patientSearch, setPatientSearch] = useState('');
  const [pageCount, setPageCount] = useState(1);
  const [selectedPatientIds, setSelectedPatientIds] = useState<Set<string>>(
    () => new Set()
  );
  const [patientListScrollElement, setPatientListScrollElement] =
    useState<HTMLDivElement | null>(null);
  const [isSavingMembers, setIsSavingMembers] = useState(false);

  const debouncedPatientSearch = useDebounce(
    patientSearch,
    SEARCH_INPUT_DEBOUNCE_MS
  );
  const normalizedPatientSearch = debouncedPatientSearch.trim() || undefined;
  const isPatientSearchPending = patientSearch !== debouncedPatientSearch;

  const familyQuery = familiesHooks.useGetFamily(props.familyId, {
    enabled: props.isOpen
  });
  const manageMembers = familiesHooks.useManageFamilyMembers();
  const family = familyQuery.data;
  const members = family?.members ?? [];

  const isPatientListEnabled =
    props.isOpen && !!props.familyId && canManageMembers;
  const patientCountQuery = useQuery(
    patientQueries.list(
      {
        page: 1,
        limit: 1
      },
      props.isOpen && canManageMembers
    )
  );
  const eligiblePatientCountQuery = useQuery(
    patientQueries.list(
      {
        page: 1,
        limit: 1,
        excludeFamilyId: props.familyId ?? undefined
      },
      isPatientListEnabled
    )
  );
  const pageNumbers = useMemo(
    () => Array.from({ length: pageCount }, (_, index) => index + 1),
    [pageCount]
  );
  const patientPageQueries = useQueries({
    queries: pageNumbers.map((page) =>
      patientQueries.list(
        {
          page,
          limit: FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE,
          search: normalizedPatientSearch,
          excludeFamilyId: props.familyId ?? undefined,
          sortBy: 'fullName',
          sortOrder: 'asc'
        },
        isPatientListEnabled
      )
    )
  });

  const loadedPatientPages = useMemo(
    () =>
      patientPageQueries
        .map((query) => query.data)
        .filter((page): page is PatientListResponse => page !== undefined)
        .sort((left, right) => left.meta.page - right.meta.page),
    [patientPageQueries]
  );

  const patientItems = useMemo(() => {
    const seenPatientIds = new Set<string>();

    return loadedPatientPages.flatMap((page) =>
      page.data.filter((patient) => {
        if (seenPatientIds.has(patient.id)) {
          return false;
        }

        seenPatientIds.add(patient.id);

        return true;
      })
    );
  }, [loadedPatientPages]);

  const lastLoadedPatientPage = loadedPatientPages.at(-1);
  const hasNextPatientPage = lastLoadedPatientPage?.meta.hasNextPage ?? false;
  const isAnyPatientPageLoading = patientPageQueries.some(
    (query) => query.isLoading
  );
  const isAnyPatientPageFetching = patientPageQueries.some(
    (query) => query.isFetching
  );
  const isLoadingNextPatientPage =
    pageCount > 1 &&
    !loadedPatientPages.some((page) => page.meta.page === pageCount) &&
    isAnyPatientPageLoading;
  const isPatientCountLoading =
    patientCountQuery.isLoading || eligiblePatientCountQuery.isLoading;
  const isInitialPatientListLoading =
    isPermissionsLoading ||
    (isPatientListEnabled &&
      patientItems.length === 0 &&
      (isAnyPatientPageLoading ||
        isPatientSearchPending ||
        isPatientCountLoading));
  const isPatientListFetching =
    isAnyPatientPageFetching || isPatientSearchPending;
  const isFamilyLoading =
    !!props.familyId && props.isOpen && familyQuery.isLoading;
  const selectedPatientIdList = useMemo(
    () => Array.from(selectedPatientIds),
    [selectedPatientIds]
  );

  const patientVirtualizer = useVirtualizer({
    count: patientItems.length,
    getScrollElement: () => patientListScrollElement,
    estimateSize: () => 68,
    overscan: 8
  });
  const virtualPatientItems = patientVirtualizer.getVirtualItems();
  const lastVirtualPatientIndex = virtualPatientItems.at(-1)?.index ?? -1;

  useEffect(() => {
    setPageCount(1);
  }, [isPatientListEnabled, normalizedPatientSearch, props.familyId]);

  useEffect(() => {
    if (!props.isOpen) {
      setPatientSearch('');
      setPageCount(1);
      setSelectedPatientIds(new Set());
    }
  }, [props.isOpen]);

  useEffect(() => {
    setSelectedPatientIds(new Set());
  }, [props.familyId]);

  const fetchNextPatientPage = useCallback(() => {
    if (
      !isPatientListEnabled ||
      !hasNextPatientPage ||
      isAnyPatientPageLoading ||
      isPatientSearchPending
    ) {
      return;
    }

    setPageCount((current) => (current === pageCount ? current + 1 : current));
  }, [
    hasNextPatientPage,
    isAnyPatientPageLoading,
    isPatientListEnabled,
    isPatientSearchPending,
    pageCount
  ]);

  useEffect(() => {
    if (
      lastVirtualPatientIndex >=
      patientItems.length - LOAD_MORE_ROW_THRESHOLD
    ) {
      fetchNextPatientPage();
    }
  }, [fetchNextPatientPage, lastVirtualPatientIndex, patientItems.length]);

  const handlePatientListScroll: UIEventHandler<HTMLDivElement> = useCallback(
    (event) => {
      event.stopPropagation();

      const element = event.currentTarget;
      const remainingScroll =
        element.scrollHeight - element.scrollTop - element.clientHeight;

      if (remainingScroll <= LOAD_MORE_SCROLL_THRESHOLD_PX) {
        fetchNextPatientPage();
      }
    },
    [fetchNextPatientPage]
  );

  const togglePatientSelection = useCallback((patientId: string) => {
    setSelectedPatientIds((current) => {
      const next = new Set(current);

      if (next.has(patientId)) {
        next.delete(patientId);
      } else {
        next.add(patientId);
      }

      return next;
    });
  }, []);

  const handleSaveMembers = useCallback(async () => {
    if (
      !canManageMembers ||
      !props.familyId ||
      !family ||
      selectedPatientIdList.length === 0 ||
      isSavingMembers
    ) {
      return;
    }

    const currentMemberIds = members.map((member) => String(member.id));
    const currentMemberIdSet = new Set(currentMemberIds);
    const addedPatientIds = selectedPatientIdList.filter(
      (patientId) => !currentMemberIdSet.has(patientId)
    );

    if (addedPatientIds.length === 0) {
      props.onClose();

      return;
    }

    const memberPatientIds = Array.from(
      new Set([...currentMemberIds, ...addedPatientIds])
    );
    const headPatientId =
      (family.headPatientId ? String(family.headPatientId) : null) ??
      currentMemberIds[0] ??
      addedPatientIds[0] ??
      null;

    props.onClose();
    setSelectedPatientIds(new Set());
    setIsSavingMembers(true);

    try {
      await manageMembers.mutateAsync({
        familyId: props.familyId,
        body: {
          memberPatientIds,
          headPatientId
        }
      });
      toast.success(t('families.toast.memberUpdated'));
    } catch (error) {
      handleConvexError(error, {
        onUnknown: (unknown) => handleAppError(unknown)
      });
    } finally {
      setIsSavingMembers(false);
    }
  }, [
    canManageMembers,
    family,
    isSavingMembers,
    manageMembers,
    members,
    props,
    selectedPatientIdList,
    t
  ]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      props.onClose();
    }
  };

  const clearPatientSearch = () => setPatientSearch('');
  const patientCount = patientCountQuery.data?.meta.total;
  const eligiblePatientCount = eligiblePatientCountQuery.data?.meta.total;
  const isEveryPatientListEmpty = patientCount === 0;
  const isEligiblePatientListEmpty = eligiblePatientCount === 0;
  const emptyPatientListTitle = isEveryPatientListEmpty
    ? t('families.dialog.noPatientsInSystem')
    : isEligiblePatientListEmpty
      ? t('families.dialog.noAssignablePatients')
      : t('common.dataTable.criteriaEmptyTitle');
  const shouldShowSearchEmptyDescription =
    !isEveryPatientListEmpty &&
    !isEligiblePatientListEmpty &&
    patientSearch.trim().length > 0;
  const isSaveDisabled =
    !canManageMembers ||
    isFamilyLoading ||
    !family ||
    selectedPatientIds.size === 0;

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={handleOpenChange}
      title={family?.name ?? t('families.detail.action.assignMembers')}
      subtitle={t('families.detail.action.assignMembers')}
      icon={UsersFourIcon}
      maxWidth="md:max-w-[560px]"
      contentClassName="max-h-[90vh]"
      bodyClassName="gap-4 py-4"
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.save')}
      onConfirm={handleSaveMembers}
      confirmDisabled={isSaveDisabled}
      isLoading={isSavingMembers}
      isEnterDisabled={() => true}
    >
      <div className="flex min-h-0 flex-col gap-3 px-4">
        <Input
          value={patientSearch}
          onChange={(event) => setPatientSearch(event.target.value)}
          placeholder={`${t('families.dialog.searchPatientsPlaceholder')}...`}
          prefixIcon={
            <MagnifyingGlassIcon className="size-4.5" weight="regular" />
          }
          suffixIcon={
            patientSearch ? (
              <IconButton
                variant="ghost"
                size="iconXs"
                icon={XIcon}
                iconProps={{
                  className: 'size-3.5 text-text-tertiary',
                  weight: 'bold'
                }}
                tooltip={t('common.tooltips.clear')}
                onClick={clearPatientSearch}
              />
            ) : isPatientListFetching ? (
              <SpinnerIcon className="size-4 animate-spin text-text-tertiary" />
            ) : undefined
          }
          className="shrink-0"
        />
        <div
          ref={setPatientListScrollElement}
          onScroll={handlePatientListScroll}
          onWheel={(event) => event.stopPropagation()}
          className="relative h-96 min-h-72 overflow-x-hidden overflow-y-auto overscroll-contain rounded-xl border border-border-default bg-background-base p-1"
        >
          {isFamilyLoading || isInitialPatientListLoading ? (
            <div className="flex h-72 items-center justify-center">
              <LoadingSpinner color="primary" size="xs" removePadding />
            </div>
          ) : patientItems.length === 0 ? (
            <div className="flex h-72 items-center justify-center px-4">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <UserCircleIcon className="size-5" weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>{emptyPatientListTitle}</EmptyTitle>
                  {shouldShowSearchEmptyDescription ? (
                    <EmptyDescription>
                      {t('common.dataTable.criteriaEmptyDescription')}
                    </EmptyDescription>
                  ) : null}
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <>
              <div
                className="relative w-full"
                style={{
                  height: `${patientVirtualizer.getTotalSize()}px`
                }}
              >
                {virtualPatientItems.map((virtualItem) => {
                  const patient = patientItems[virtualItem.index];
                  if (!patient) return null;

                  const isSelected = selectedPatientIds.has(patient.id);
                  const previousPatient = patientItems[virtualItem.index - 1];
                  const nextPatient = patientItems[virtualItem.index + 1];

                  return (
                    <PatientSelectionRow
                      key={patient.id}
                      patient={patient}
                      isSelected={isSelected}
                      selectionRadiusClassName={getSelectedPatientRowRadiusClassName(
                        {
                          isSelected,
                          isPreviousSelected: previousPatient
                            ? selectedPatientIds.has(previousPatient.id)
                            : false,
                          isNextSelected: nextPatient
                            ? selectedPatientIds.has(nextPatient.id)
                            : false
                        }
                      )}
                      isDisabled={isSavingMembers}
                      style={{
                        height: `${virtualItem.size}px`,
                        transform: `translateY(${virtualItem.start}px)`
                      }}
                      onToggle={() => togglePatientSelection(patient.id)}
                    />
                  );
                })}
              </div>
              {isLoadingNextPatientPage ? (
                <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                  <SpinnerIcon className="size-4 animate-spin" />
                  <span>{t('common.loading')}</span>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </DialogWrapper>
  );
}

interface PatientSelectionRowProps {
  patient: FamilyCandidatePatient;
  isSelected: boolean;
  selectionRadiusClassName: string;
  isDisabled: boolean;
  style: CSSProperties;
  onToggle: () => void;
}

function PatientSelectionRow(props: PatientSelectionRowProps) {
  const secondaryText =
    props.patient.phone ??
    props.patient.email ??
    props.patient.family?.name ??
    props.patient.customId;

  return (
    <button
      type="button"
      aria-pressed={props.isSelected}
      disabled={props.isDisabled}
      onClick={props.onToggle}
      style={props.style}
      className={cn(
        'absolute start-0 top-0 flex w-full items-center gap-3 px-3 py-2.5 text-start outline-hidden transition-colors',
        props.selectionRadiusClassName,
        props.isSelected
          ? 'bg-secondary text-secondary-foreground'
          : 'bg-transparent text-text-primary hover:bg-background-surface active:bg-background-elevated',
        props.isDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
      )}
    >
      <UserAvatar
        name={props.patient.fullName}
        imageUrl={props.patient.photoUrl}
        size="md"
        variant="soft"
        className="shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <TruncateText className="min-w-0 text-sm font-medium text-inherit">
          {props.patient.fullName}
        </TruncateText>
        {secondaryText ? (
          <TruncateText
            className={cn(
              'min-w-0 text-xs',
              props.isSelected ? 'text-current/75' : 'text-text-tertiary'
            )}
          >
            {secondaryText}
          </TruncateText>
        ) : null}
      </div>
      {props.isSelected ? (
        <span className="ms-auto flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CheckIcon className="size-3.5" weight="bold" />
        </span>
      ) : null}
    </button>
  );
}
