import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FamilyCandidatePatient } from '@/@types/pages/_app/families/family-details-dialog';
import { api as convexApi } from '@/lib/convex/api';
import type { ConvexFamilyDto, ConvexFamilyMember } from '@/lib/convex/api';
import { asConvexId } from '@/lib/convex/convex-ids';
import {
  useQuery as useConvexQuery,
  useMutation
} from '@/lib/convex/convex-react-bindings';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import type { PatientResponse } from '@/lib/convex/data/patients/types';
import { handleConvexError } from '@/lib/convex/errors';
import { queryFamily } from '@/lib/convex/family-helpers';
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
import { useConvex } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { useDialog } from '@/components/dialogts/ui/dialog';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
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
import { useDebounce } from '@/hooks/common/debounce';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { handleApiError } from '@/utils/common/handle-api-error';

interface FamilyDetailsDialogProps {
  isOpen: boolean;
  familyId: string | null;
  onClose: () => void;
}

const PICKER_PAGE_SIZE = 100;

function getPatientFamilyId(patient: PatientResponse): string | null {
  const patientWithFamilyId = patient as PatientResponse & {
    familyId?: string | null;
  };

  return patientWithFamilyId.familyId ?? patient.family?.id ?? null;
}

function FamilyDetailsDialogContent(props: FamilyDetailsDialogProps) {
  const { t } = useTranslation();
  const convex = useConvex();
  const { isMobile } = useDialog();
  const contentRef = useRef<HTMLDivElement>(null);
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

  const family = useConvexQuery(
    convexApi.families.get,
    props.familyId && props.isOpen ? { familyId: props.familyId } : 'skip'
  );
  const manageMembers = useMutation(convexApi.families.manageMembers);
  const [isMemberMutating, setIsMemberMutating] = useState(false);
  const [patientFamilyMap, setPatientFamilyMap] = useState<
    Record<string, string | null>
  >({});

  const isFamilyQueryLoading =
    !!props.familyId && props.isOpen && family === undefined;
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

  const patientsQuery = patientsHooks.useGetPatientsSummary(
    {
      search: debouncedPatientSearch,
      page: 1,
      limit: PICKER_PAGE_SIZE
    },
    {
      enabled: props.isOpen && !!props.familyId && isAddPopoverOpen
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
    overscan: 5,
    paddingStart: 4,
    paddingEnd: 4
  });

  const isPatientPickerSearching = patientSearch !== debouncedPatientSearch;
  const isPatientPickerLoading =
    patientsQuery.isLoading && patientItems.length === 0;
  const isPatientPickerFetching =
    patientsQuery.isLoading ||
    patientsQuery.isFetching ||
    isPatientPickerSearching;

  useEffect(() => {
    if (!isAddPopoverOpen || patientItems.length === 0) {
      setPatientFamilyMap({});

      return;
    }

    let cancelled = false;
    void (async () => {
      const results = await Promise.all(
        patientItems.map(async (item) => {
          try {
            const detail = (await convex.query(convexApi.patients.get, {
              patientId: asConvexId('patients', item.id)
            })) as PatientResponse;

            return [item.id, getPatientFamilyId(detail)] as const;
          } catch {
            return [item.id, null] as const;
          }
        })
      );
      if (!cancelled) {
        setPatientFamilyMap(Object.fromEntries(results));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [convex, isAddPopoverOpen, patientItems]);

  const updateFamilyMembers = useCallback(
    async (
      familyId: string,
      memberPatientIds: string[],
      headPatientId: string | null
    ) => {
      setIsMemberMutating(true);

      try {
        await manageMembers({
          familyId,
          memberPatientIds,
          headPatientId
        });
        toast.success(t('families.toast.memberUpdated'));
      } catch (error) {
        handleConvexError(error, {
          onUnknown: (unknown) => handleApiError(unknown)
        });
      } finally {
        setIsMemberMutating(false);
      }
    },
    [manageMembers, t]
  );

  const handleRemoveMember = async (memberId: string) => {
    if (!props.familyId || isMemberMutating) return;

    let freshFamily: ConvexFamilyDto;
    try {
      freshFamily = await queryFamily(props.familyId);
    } catch (error) {
      handleApiError(error);

      return;
    }

    const freshMembers = freshFamily.members ?? [];
    const updatedMemberIds = freshMembers
      .filter((m) => m.id !== memberId)
      .map((m) => m.id);
    const newHeadPatientId =
      freshFamily.headPatientId === memberId ? null : freshFamily.headPatientId;

    await updateFamilyMembers(
      props.familyId,
      updatedMemberIds,
      newHeadPatientId
    );
  };

  const handleSetAsHead = async (memberId: string) => {
    if (!props.familyId || isMemberMutating) return;

    let freshFamily: ConvexFamilyDto;
    try {
      freshFamily = await queryFamily(props.familyId);
    } catch (error) {
      handleApiError(error);

      return;
    }

    const freshMembers = freshFamily.members ?? [];
    await updateFamilyMembers(
      props.familyId,
      freshMembers.map((m) => m.id),
      memberId
    );
  };

  const handleToggleMember = useCallback(
    async (patient: FamilyCandidatePatient) => {
      if (!props.familyId || isMemberMutating) return;

      const currentFamilyId = props.familyId;

      let freshFamily: ConvexFamilyDto;
      try {
        freshFamily = await queryFamily(currentFamilyId);
      } catch (error) {
        handleApiError(error);

        return;
      }

      const freshMembers = freshFamily.members ?? [];
      const freshMemberIds = new Set(freshMembers.map((m) => String(m.id)));
      const isMemberInCurrentFamily = freshMemberIds.has(String(patient.id));

      let patientFamilyId = patientFamilyMap[patient.id];

      if (patientFamilyId === undefined) {
        try {
          const patientDetail = (await convex.query(convexApi.patients.get, {
            patientId: asConvexId('patients', patient.id)
          })) as PatientResponse;
          patientFamilyId = getPatientFamilyId(patientDetail);
        } catch (error) {
          handleApiError(error);

          return;
        }
      }

      const isMemberInOtherFamily =
        !!patientFamilyId && patientFamilyId !== currentFamilyId;

      if (isMemberInOtherFamily && patientFamilyId) {
        try {
          const otherFamilyDetail = await queryFamily(patientFamilyId);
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
            onUnknown: (unknown) => handleApiError(unknown)
          });
        }

        return;
      }

      const updatedMemberIds = isMemberInCurrentFamily
        ? freshMembers
            .filter((member) => member.id !== patient.id)
            .map((member) => member.id)
        : [patient.id, ...freshMembers.map((member) => member.id)];
      const nextHeadPatientId =
        !isMemberInCurrentFamily && updatedMemberIds.length === 1
          ? patient.id
          : isMemberInCurrentFamily && freshFamily.headPatientId === patient.id
            ? null
            : freshFamily.headPatientId;

      await updateFamilyMembers(
        currentFamilyId,
        updatedMemberIds,
        nextHeadPatientId
      );
    },
    [
      convex,
      isMemberMutating,
      patientFamilyMap,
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

  useEffect(() => {
    if (props.isOpen) {
      return;
    }

    setSearch('');
    setPatientSearch('');
    setIsAddPopoverOpen(false);
  }, [props.isOpen]);

  useEffect(() => {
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
      className="overflow-hidden transition-[height] duration-300 ease-out"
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
                >
                  <div className="flex items-center gap-2 border-b border-border-default px-3 py-2.5">
                    <MagnifyingGlassIcon
                      className="size-4 text-text-tertiary"
                      weight="regular"
                    />
                    <input
                      type="text"
                      value={patientSearch}
                      onChange={(event) => setPatientSearch(event.target.value)}
                      placeholder={`${t('families.dialog.searchPatientsPlaceholder')}\u2026`}
                      autoComplete="off"
                      spellCheck={false}
                      autoFocus={isAddPopoverOpen && canAutoFocus()}
                      className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
                    />
                    {isPatientPickerFetching && (
                      <SpinnerIcon className="size-4 shrink-0 animate-spin text-text-tertiary" />
                    )}
                  </div>
                  <div
                    ref={setPickerScrollElement}
                    onWheel={(event) => event.stopPropagation()}
                    className="max-h-64 min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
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
                                ? t('families.dialog.noPatientsFound')
                                : t('families.dialog.noPatients')}
                            </EmptyTitle>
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

                            const patientFamilyId = patientFamilyMap[item.id];
                            const isAddedToCurrentFamily = memberIds.has(
                              item.id
                            );
                            const isAdded =
                              isAddedToCurrentFamily ||
                              (!!patientFamilyId &&
                                patientFamilyId !== props.familyId);
                            const isDisabled = isMemberMutating;

                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleToggleMember(item)}
                                disabled={isDisabled}
                                style={{
                                  height: `${virtualItem.size}px`,
                                  transform: `translateY(${virtualItem.start}px)`
                                }}
                                className={cn(
                                  'absolute inset-x-1 top-0 flex items-center gap-3 rounded-lg px-3 py-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                                  isDisabled
                                    ? 'cursor-not-allowed opacity-60'
                                    : 'cursor-pointer hover:bg-secondary/40'
                                )}
                              >
                                <UserAvatar
                                  name={item.fullName}
                                  imageUrl={item.photoUrl}
                                  size="sm"
                                  className="shrink-0"
                                />
                                <TruncateText className="min-w-0 flex-1 text-sm font-medium text-text-primary">
                                  {item.fullName}
                                </TruncateText>
                                {isAdded && (
                                  <CheckIcon
                                    className="ms-auto size-4 shrink-0 text-primary"
                                    weight="bold"
                                  />
                                )}
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        )}
        <div className="overflow-hidden px-4 pb-6">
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
                    {search
                      ? t('families.dialog.noMembersFound')
                      : t('families.dialog.noMembers')}
                  </EmptyTitle>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div
              className="max-h-64 overflow-x-hidden overflow-y-auto overscroll-contain"
              onWheel={(e) => e.stopPropagation()}
            >
              {filteredMembers.map((member, index) => (
                <MemberRow
                  key={member.id}
                  member={member}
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
  const titleFamily = useConvexQuery(
    convexApi.families.get,
    props.familyId && props.isOpen ? { familyId: props.familyId } : 'skip'
  );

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
  member: ConvexFamilyMember;
  isFirst: boolean;
  onRemove: () => void;
  onSetAsHead: () => void;
}

function MemberRow({ member, isFirst, onRemove, onSetAsHead }: MemberRowProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        'flex w-full items-center gap-3 rounded-xl border border-border-default bg-background-base p-3 transition-colors hover:bg-background-surface',
        !isFirst && 'mt-3'
      )}
    >
      <UserAvatar
        name={member.fullName}
        size="md"
        variant="soft"
        className="shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <TruncateText className="min-w-0 w-full text-sm font-medium text-text-primary">
          {member.fullName}
        </TruncateText>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {member.isHead && (
          <Badge
            variant="outline"
            className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400 shrink-0"
            icon={<CrownIcon weight="fill" className="text-amber-500" />}
          >
            {t('families.dialog.head')}
          </Badge>
        )}
        {!member.isHead && (
          <IconButton
            variant="ghost"
            size="equal"
            icon={CrownIcon}
            iconProps={{ className: 'size-4', weight: 'regular' }}
            tooltip={t('families.action.setAsHead')}
            onClick={onSetAsHead}
            className="size-8 text-text-tertiary hover:text-amber-600"
          />
        )}
        <IconButton
          variant="ghost"
          size="equal"
          icon={TrashIcon}
          iconProps={{ className: 'size-4', weight: 'regular' }}
          tooltip={t('families.dialog.removeMember')}
          onClick={onRemove}
          className="size-8 text-text-tertiary hover:text-destructive hover:bg-destructive/10 active:bg-destructive/15"
        />
      </div>
    </div>
  );
}
