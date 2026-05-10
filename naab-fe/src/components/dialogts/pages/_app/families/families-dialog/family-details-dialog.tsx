import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type { FamilyCandidatePatient } from '@/@types/pages/_app/families/family-details-dialog';
import { getFamily } from '@/lib/convex/client-functions';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type { FamilyMember } from '@/lib/convex/data/families';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { handleAppError, handleConvexError } from '@/lib/errors';
import {
  CheckIcon,
  CrownIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  SpinnerIcon,
  TrashIcon,
  UserCircleIcon,
  UsersFourIcon,
  XIcon
} from '@phosphor-icons/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { resolveRetainedFamilyHeadPatientId } from './family-member-head';
import {
  FloatingListHighlightItem,
  FloatingListHighlightLayer
} from '@/components/common/floating-list-highlight';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DialogWrapper,
  useDialog
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useDebounce } from '@/hooks/common/debounce';
import { useDropdownListNavigation } from '@/hooks/common/dropdown-list-navigation';
import { usePermissions } from '@/hooks/common/permissions';
import { cn } from '@/utils/common/cn';

interface FamilyDetailsDialogProps {
  isOpen: boolean;
  familyId: string | null;
  onClose: () => void;
}

const PICKER_PAGE_SIZE = 100;
const MEMBER_HEIGHT_ANIMATION_MS = 300;

interface PatientFamilyReference {
  familyId?: string | null;
  family?: { id?: string | null } | null;
}

function getPatientFamilyId(patient: PatientFamilyReference): string | null {
  return patient.familyId ?? patient.family?.id ?? null;
}

function FamilyDetailsDialogContent(props: FamilyDetailsDialogProps) {
  const { t } = useTranslation();
  const { isMobile } = useDialog();
  const permissions = usePermissions();
  const canManageMembers =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
  const contentRef = useRef<HTMLDivElement>(null);
  const patientSearchInputRef = useRef<HTMLInputElement>(null);
  const memberHeightAnimationTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const [contentHeight, setContentHeight] = useState<number | undefined>(
    undefined
  );
  const [search, setSearch] = useState('');
  const [isAddPopoverOpen, setIsAddPopoverOpen] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [pickerScrollElement, setPickerScrollElement] =
    useState<HTMLDivElement | null>(null);
  const debouncedPatientSearch = useDebounce(
    patientSearch,
    SEARCH_INPUT_DEBOUNCE_MS
  );

  const familyQuery = familiesHooks.useGetFamily(props.familyId, {
    enabled: props.isOpen
  });
  const manageMembers = familiesHooks.useManageFamilyMembers();
  const [isMemberMutating, setIsMemberMutating] = useState(false);
  const [isMemberHeightAnimating, setIsMemberHeightAnimating] = useState(false);

  const isFamilyQueryLoading =
    !!props.familyId && props.isOpen && familyQuery.isLoading;
  const isHeightTransitionEnabled = props.isOpen && isMemberHeightAnimating;
  const family = familyQuery.data;
  const members = family?.members ?? [];
  const memberIds = useMemo(
    () => new Set(members.map((member) => String(member.id))),
    [members]
  );

  const normalizedSearch = search.trim().toLowerCase();
  const filteredMembers = normalizedSearch
    ? members.filter((member) =>
        member.fullName.toLowerCase().includes(normalizedSearch)
      )
    : members;

  const patientsQuery = patientsHooks.useGetPatients(
    {
      search: debouncedPatientSearch,
      page: 1,
      limit: PICKER_PAGE_SIZE
    },
    {
      enabled:
        props.isOpen && !!props.familyId && isAddPopoverOpen && canManageMembers
    }
  );

  const patientItems = useMemo(
    () => patientsQuery.data?.data ?? [],
    [patientsQuery.data?.data]
  );

  const patientVirtualizer = useVirtualizer({
    count: patientItems.length,
    getScrollElement: () => pickerScrollElement,
    estimateSize: () => 52,
    overscan: 5
  });

  const isPatientPickerSearching = patientSearch !== debouncedPatientSearch;
  const isPatientPickerLoading =
    patientsQuery.isLoading && patientItems.length === 0;
  const isPatientPickerFetching =
    patientsQuery.isLoading ||
    patientsQuery.isFetching ||
    isPatientPickerSearching;

  const clearMemberHeightAnimationTimeout = useCallback(() => {
    if (memberHeightAnimationTimeoutRef.current === null) {
      return;
    }

    clearTimeout(memberHeightAnimationTimeoutRef.current);
    memberHeightAnimationTimeoutRef.current = null;
  }, []);

  const updateFamilyMembers = useCallback(
    async (
      familyId: string,
      memberPatientIds: string[],
      headPatientId: string | null
    ): Promise<boolean> => {
      clearMemberHeightAnimationTimeout();
      setIsMemberHeightAnimating(true);
      setIsMemberMutating(true);

      try {
        await manageMembers.mutateAsync({
          familyId,
          body: {
            memberPatientIds,
            headPatientId
          }
        });
        toast.success(t('families.toast.memberUpdated'));

        return true;
      } catch (error) {
        handleConvexError(error, {
          onUnknown: (unknown) => handleAppError(unknown)
        });

        return false;
      } finally {
        setIsMemberMutating(false);
        memberHeightAnimationTimeoutRef.current = setTimeout(() => {
          setIsMemberHeightAnimating(false);
          memberHeightAnimationTimeoutRef.current = null;
        }, MEMBER_HEIGHT_ANIMATION_MS);
      }
    },
    [clearMemberHeightAnimationTimeout, manageMembers, t]
  );

  const handleRemoveMember = async (memberId: string) => {
    if (!canManageMembers || !props.familyId || isMemberMutating) return;

    const updatedMemberIds = members
      .filter((m) => m.id !== memberId)
      .map((m) => m.id);
    const newHeadPatientId = resolveRetainedFamilyHeadPatientId(
      updatedMemberIds,
      family?.headPatientId ?? null
    );

    await updateFamilyMembers(
      props.familyId,
      updatedMemberIds,
      newHeadPatientId
    );
  };

  const handleSetAsHead = async (memberId: string) => {
    if (!canManageMembers || !props.familyId || isMemberMutating) return;
    if (!members.some((member) => member.id === memberId)) return;

    await updateFamilyMembers(
      props.familyId,
      members.map((member) => member.id),
      memberId
    );
  };

  const handleToggleMember = useCallback(
    async (patient: FamilyCandidatePatient) => {
      if (!canManageMembers || !props.familyId || isMemberMutating) return;

      const currentFamilyId = props.familyId;
      const freshMemberIds = new Set(members.map((m) => String(m.id)));
      const isMemberInCurrentFamily = freshMemberIds.has(String(patient.id));

      const patientFamilyId = getPatientFamilyId(patient);

      const isMemberInOtherFamily =
        !!patientFamilyId && patientFamilyId !== currentFamilyId;

      if (isMemberInOtherFamily && patientFamilyId) {
        try {
          const otherFamilyDetail = await getFamily(patientFamilyId);
          const remainingMemberIds = (otherFamilyDetail.members ?? [])
            .map((member) => member.id)
            .filter((memberId) => memberId !== patient.id);
          const nextHeadPatientId =
            otherFamilyDetail.headPatientId &&
            remainingMemberIds.includes(otherFamilyDetail.headPatientId)
              ? otherFamilyDetail.headPatientId
              : (remainingMemberIds[0] ?? null);
          await updateFamilyMembers(
            patientFamilyId,
            remainingMemberIds,
            nextHeadPatientId
          );
        } catch (error) {
          handleConvexError(error, {
            onUnknown: (unknown) => handleAppError(unknown)
          });
        }

        return;
      }

      const updatedMemberIds = isMemberInCurrentFamily
        ? members
            .filter((member) => member.id !== patient.id)
            .map((member) => member.id)
        : [patient.id, ...members.map((member) => member.id)];
      const nextHeadPatientId =
        !isMemberInCurrentFamily && updatedMemberIds.length === 1
          ? patient.id
          : isMemberInCurrentFamily
            ? resolveRetainedFamilyHeadPatientId(
                updatedMemberIds,
                family?.headPatientId ?? null
              )
            : (family?.headPatientId ?? null);

      await updateFamilyMembers(
        currentFamilyId,
        updatedMemberIds,
        nextHeadPatientId
      );
    },
    [
      canManageMembers,
      family?.headPatientId,
      isMemberMutating,
      members,
      props.familyId,
      updateFamilyMembers
    ]
  );

  const handleAddPopoverOpenChange = useCallback((open: boolean) => {
    setIsAddPopoverOpen(open);
    if (!open) {
      setPatientSearch('');
    }
  }, []);

  const handlePatientPickerSelect = useCallback(
    (patient: FamilyCandidatePatient) => {
      void handleToggleMember(patient);
    },
    [handleToggleMember]
  );

  const handlePatientPickerNavigationClose = useCallback(() => {
    handleAddPopoverOpenChange(false);
    patientSearchInputRef.current?.blur();
  }, [handleAddPopoverOpenChange]);

  const patientPickerNavigation =
    useDropdownListNavigation<FamilyCandidatePatient>({
      isOpen: isAddPopoverOpen,
      items: patientItems,
      getItemKey: (item) => item.id,
      listContainerElement: pickerScrollElement,
      resetKey: debouncedPatientSearch,
      stopPropagationOnSelect: true,
      onSelect: handlePatientPickerSelect,
      onClose: handlePatientPickerNavigationClose,
      onScrollToItem: (_item, index, reason) => {
        patientVirtualizer.scrollToIndex(index, {
          align: reason === 'initial' ? 'center' : 'auto'
        });
      }
    });

  useEffect(() => {
    if (props.isOpen) {
      return;
    }

    setSearch('');
    setPatientSearch('');
    setIsAddPopoverOpen(false);
    setIsMemberHeightAnimating(false);
    clearMemberHeightAnimationTimeout();
  }, [clearMemberHeightAnimationTimeout, props.isOpen]);

  useEffect(() => {
    return () => clearMemberHeightAnimationTimeout();
  }, [clearMemberHeightAnimationTimeout]);

  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) {
      return;
    }

    const updateContentHeight = () => {
      setContentHeight(element.scrollHeight);
    };

    const observer = new ResizeObserver(updateContentHeight);

    updateContentHeight();
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const searchInput = (
    <Input
      {...(isMobile ? { size: '3xl' as const, variant: 'ghost' as const } : {})}
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      placeholder={t('families.dialog.searchMembersPlaceholder')}
      prefixIcon={
        <MagnifyingGlassIcon
          className={isMobile ? 'size-5' : 'size-4.5'}
          weight="regular"
        />
      }
      suffixIcon={
        search ? (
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
            onClick={() => setSearch('')}
          />
        ) : undefined
      }
      className="min-w-0 flex-1"
    />
  );

  return (
    <div
      className={cn(
        'overflow-hidden',
        isHeightTransitionEnabled && 'transition-[height] duration-300 ease-out'
      )}
      style={
        contentHeight !== undefined ? { height: contentHeight } : undefined
      }
    >
      <div ref={contentRef} className="flex flex-col gap-y-3">
        {isMobile ? (
          searchInput
        ) : (
          <div className="shrink-0 px-4">
            <div className="flex items-center gap-2">
              {searchInput}
              {canManageMembers ? (
                <Popover
                  open={isAddPopoverOpen}
                  onOpenChange={handleAddPopoverOpenChange}
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="lgTall"
                      className="shrink-0 gap-1.5"
                    >
                      <PlusIcon className="size-4" weight="bold" />
                      {t('families.dialog.addMember')}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    sideOffset={8}
                    className="flex max-h-(--radix-popover-content-available-height) w-80 flex-col overflow-hidden p-0"
                    onKeyDown={patientPickerNavigation.handleKeyDown}
                  >
                    <div className="flex items-center gap-2 border-b border-border-default px-3 py-2.5">
                      <MagnifyingGlassIcon
                        className="size-4 text-text-tertiary"
                        weight="regular"
                      />
                      <input
                        ref={patientSearchInputRef}
                        type="text"
                        value={patientSearch}
                        onChange={(event) =>
                          setPatientSearch(event.target.value)
                        }
                        onKeyDown={patientPickerNavigation.handleKeyDown}
                        placeholder={`${t('families.dialog.searchPatientsPlaceholder')}\u2026`}
                        autoComplete="off"
                        spellCheck={false}
                        autoFocus={isAddPopoverOpen}
                        className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
                      />
                      {isPatientPickerFetching && (
                        <SpinnerIcon className="size-4 shrink-0 animate-spin text-text-tertiary" />
                      )}
                    </div>
                    <div
                      ref={setPickerScrollElement}
                      onWheel={(event) => event.stopPropagation()}
                      className="relative isolate max-h-64 min-h-0 flex-1 scroll-py-1 overflow-x-hidden overflow-y-auto overscroll-contain p-1"
                    >
                      <FloatingListHighlightLayer
                        motionKey="family-details-patient-picker-highlight"
                        roundedClassName="rounded-lg"
                        slab={patientPickerNavigation.slabHighlight}
                      >
                        {isPatientPickerLoading ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
                            <SpinnerIcon className="size-4 animate-spin" />
                            <span>{t('common.loading')}</span>
                          </div>
                        ) : patientItems.length === 0 ? (
                          <div className="flex items-center justify-center py-6">
                            <Empty>
                              <EmptyHeader>
                                <EmptyMedia variant="icon">
                                  <UserCircleIcon
                                    className="size-5"
                                    weight="duotone"
                                  />
                                </EmptyMedia>
                                <EmptyTitle>
                                  {patientSearch.trim()
                                    ? t('common.dataTable.criteriaEmptyTitle')
                                    : t('families.dialog.noPatients')}
                                </EmptyTitle>
                                {patientSearch.trim() && (
                                  <EmptyDescription>
                                    {t(
                                      'common.dataTable.criteriaEmptyDescription'
                                    )}
                                  </EmptyDescription>
                                )}
                              </EmptyHeader>
                            </Empty>
                          </div>
                        ) : (
                          <div
                            className="relative w-full"
                            style={{
                              height: `${patientVirtualizer.getTotalSize()}px`
                            }}
                          >
                            {patientVirtualizer
                              .getVirtualItems()
                              .map((virtualItem) => {
                                const item = patientItems[virtualItem.index];
                                if (!item) return null;

                                const patientFamilyId =
                                  getPatientFamilyId(item);
                                const isAddedToCurrentFamily = memberIds.has(
                                  item.id
                                );
                                const isAdded =
                                  isAddedToCurrentFamily ||
                                  (!!patientFamilyId &&
                                    patientFamilyId !== props.familyId);
                                const isDisabled = isMemberMutating;

                                return (
                                  <FloatingListHighlightItem
                                    key={item.id}
                                    asChild
                                    itemKey={item.id}
                                    onRequestHighlight={() => {
                                      patientPickerNavigation.requestHighlightForIndex(
                                        virtualItem.index
                                      );
                                    }}
                                  >
                                    {({ isHighlighted }) => (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleMember(item)}
                                        disabled={isDisabled}
                                        style={{
                                          height: `${virtualItem.size}px`,
                                          transform: `translateY(${virtualItem.start}px)`
                                        }}
                                        className={cn(
                                          'absolute start-0 top-0 z-10 flex w-full items-center gap-3 rounded-lg bg-transparent px-3 py-2 text-start text-text-primary outline-hidden transition-[color] duration-200 active:bg-secondary-active active:text-secondary-foreground',
                                          isHighlighted &&
                                            'text-secondary-foreground',
                                          isDisabled
                                            ? 'cursor-not-allowed opacity-60'
                                            : 'cursor-pointer'
                                        )}
                                      >
                                        <UserAvatar
                                          name={item.fullName}
                                          imageUrl={item.photoUrl}
                                          size="sm"
                                          className="shrink-0"
                                        />
                                        <TruncateText className="min-w-0 flex-1 text-sm font-medium text-inherit">
                                          {item.fullName}
                                        </TruncateText>
                                        {isAdded && (
                                          <CheckIcon
                                            className={cn(
                                              'ms-auto size-4 shrink-0',
                                              isHighlighted
                                                ? 'text-current'
                                                : 'text-primary'
                                            )}
                                            weight="bold"
                                          />
                                        )}
                                      </button>
                                    )}
                                  </FloatingListHighlightItem>
                                );
                              })}
                          </div>
                        )}
                      </FloatingListHighlightLayer>
                    </div>
                  </PopoverContent>
                </Popover>
              ) : null}
            </div>
          </div>
        )}
        <div className="overflow-hidden px-4">
          {isFamilyQueryLoading ? (
            <div className="flex items-center justify-center">
              <LoadingSpinner color="primary" size="xs" removePadding />
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="flex items-center justify-center">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <UserCircleIcon className="size-5" weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {search.trim()
                      ? t('common.dataTable.criteriaEmptyTitle')
                      : t('families.dialog.noMembers')}
                  </EmptyTitle>
                  {search.trim() && (
                    <EmptyDescription>
                      {t('common.dataTable.criteriaEmptyDescription')}
                    </EmptyDescription>
                  )}
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div
              className="max-h-64 overflow-x-hidden overflow-y-auto overscroll-contain pb-6 hide-scrollbar"
              onWheel={(e) => e.stopPropagation()}
            >
              {filteredMembers.map((member, index) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  canManageMembers={canManageMembers}
                  isFirst={index === 0}
                  onRemove={() => handleRemoveMember(member.id)}
                  onSetAsHead={() => handleSetAsHead(member.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function FamilyDetailsDialog(props: FamilyDetailsDialogProps) {
  const { t } = useTranslation();
  const titleFamily = familiesHooks.useGetFamily(props.familyId, {
    enabled: props.isOpen
  }).data;

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      props.onClose();
    }
  };

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={handleOpenChange}
      title={titleFamily?.name ?? t('families.dialog.detailsTitle')}
      icon={UsersFourIcon}
      hideFooter
      maxWidth="md:max-w-[500px]"
      allowContentOverflow
      bodyClassName="py-0 pt-6"
    >
      <FamilyDetailsDialogContent
        isOpen={props.isOpen}
        familyId={props.familyId}
        onClose={props.onClose}
      />
    </DialogWrapper>
  );
}

interface MemberRowProps {
  member: FamilyMember;
  canManageMembers: boolean;
  isFirst: boolean;
  onRemove: () => void;
  onSetAsHead: () => void;
}

function MemberRow(props: MemberRowProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        'flex w-full items-center gap-3 rounded-xl border border-border-default bg-background-base px-3 py-4 transition-colors hover:bg-background-surface',
        !props.isFirst && 'mt-3'
      )}
    >
      <UserAvatar
        name={props.member.fullName}
        size="md"
        variant="soft"
        className="shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <TruncateText className="min-w-0 w-full text-sm font-medium text-text-primary">
          {props.member.fullName}
        </TruncateText>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {props.member.isHead && (
          <IconButton
            type="button"
            variant="ghost"
            size="equal"
            icon={CrownIcon}
            iconProps={{ className: 'size-4', weight: 'fill' }}
            tooltip={false}
            aria-label={t('families.dialog.head')}
            disabled
            className="size-8 cursor-default border-amber-200/70 bg-amber-50 text-amber-600 opacity-100 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-400"
          />
        )}
        {!props.member.isHead && props.canManageMembers && (
          <IconButton
            variant="ghost"
            size="equal"
            icon={CrownIcon}
            iconProps={{ className: 'size-4', weight: 'regular' }}
            tooltip={t('families.action.setAsHead')}
            onClick={props.onSetAsHead}
            className="size-8 text-text-tertiary hover:text-amber-600"
          />
        )}
        {props.canManageMembers ? (
          <IconButton
            variant="ghost"
            size="equal"
            icon={TrashIcon}
            iconProps={{ className: 'size-4', weight: 'regular' }}
            tooltip={t('families.dialog.removeMember')}
            onClick={props.onRemove}
            className="size-8 text-text-tertiary hover:text-destructive hover:bg-destructive/10 active:bg-destructive/15"
          />
        ) : null}
      </div>
    </div>
  );
}
