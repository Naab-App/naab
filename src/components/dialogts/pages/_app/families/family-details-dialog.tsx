import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type { FamilyCandidatePatient } from '@/@types/pages/_app/families/family-details-dialog';
import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import type { FunctionArgs } from 'convex/server';
import type {
  ConvexFamilyDto,
  ConvexFamilyMember,
  PatientResponse
} from '@/lib/convex/api';

import { convexClient } from '@/lib/convex/client';
import { handleConvexError } from '@/lib/convex/errors';
import { queryFamily } from '@/lib/convex/family-helpers';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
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
import { useQuery as useConvexQuery, useMutation } from '@/lib/convex/convex-react-bindings';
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

const SCROLL_THRESHOLD = 0.8;
const PICKER_PAGE_SIZE = 20;

interface HideOnMobileDialogProps {
  children: ReactNode;
}

function HideOnMobileDialog(props: HideOnMobileDialogProps) {
  const { isMobile } = useDialog();

  if (isMobile) {
    return null;
  }

  return props.children;
}

function getPatientFamilyId(patient: PatientResponse): string | null {
  const patientWithFamilyId = patient as PatientResponse & {
    familyId?: string | null;
  };

  return patientWithFamilyId.familyId ?? patient.family?.id ?? null;
}

function FamilyDetailsDialogContent(props: FamilyDetailsDialogProps) {
  const { t } = useTranslation();
  const { isMobile } = useDialog();
  const canUpdate = true;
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

  const filteredMembers = search.trim()
    ? members.filter((m) =>
        m.fullName.toLowerCase().includes(search.trim().toLowerCase())
      )
    : members;

  const patientsQuery = patientsHooks.useInfinitePatientsSummary(
    debouncedPatientSearch,
    {
      enabled: props.isOpen && !!props.familyId && isAddPopoverOpen,
      limit: PICKER_PAGE_SIZE
    }
  );

  const patientItems = useMemo(
    () => patientsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [patientsQuery.data?.pages]
  );

  const patientVirtualizer = useVirtualizer({
    count: patientItems.length,
    getScrollElement: () => pickerScrollElement,
    estimateSize: () => 52,
    overscan: 5,
    paddingStart: 4,
    paddingEnd: 4
  });

  const handlePatientPickerScroll = useCallback(() => {
    if (!pickerScrollElement) return;
    if (!patientsQuery.hasNextPage || patientsQuery.isFetchingNextPage) return;

    const { scrollTop, scrollHeight, clientHeight } = pickerScrollElement;
    const scrollPercentage = (scrollTop + clientHeight) / scrollHeight;

    if (scrollPercentage > SCROLL_THRESHOLD) {
      void patientsQuery.fetchNextPage();
    }
  }, [
    patientsQuery.fetchNextPage,
    patientsQuery.hasNextPage,
    patientsQuery.isFetchingNextPage,
    pickerScrollElement
  ]);

  useEffect(() => {
    if (!pickerScrollElement) return;

    pickerScrollElement.addEventListener('scroll', handlePatientPickerScroll);

    return () =>
      pickerScrollElement.removeEventListener(
        'scroll',
        handlePatientPickerScroll
      );
  }, [pickerScrollElement, handlePatientPickerScroll]);

  const isPatientPickerSearching = patientSearch !== debouncedPatientSearch;
  const isPatientPickerLoading =
    patientsQuery.isLoading && patientItems.length === 0;
  const isPatientPickerFetching =
    patientsQuery.isFetching || isPatientPickerSearching;

  const patientItemsKey = useMemo(
    () => patientItems.map((p) => p.id).join(','),
    [patientItems]
  );

  useEffect(() => {
    if (!isAddPopoverOpen || !convexClient || patientItems.length === 0) {
      setPatientFamilyMap({});

      return;
    }

    const client = convexClient;
    let cancelled = false;
    void (async () => {
      const results = await Promise.all(
        patientItems.map(async (item) => {
          try {
            const detail = (await client.query(
              convexApi.patients.get,
              castConvexArgs<FunctionArgs<typeof convexApi.patients.get>>({
                patientId: item.id
              })
            )) as PatientResponse;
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
  }, [isAddPopoverOpen, patientItems, patientItemsKey]);

  const handleRemoveMember = async (memberId: string) => {
    if (!props.familyId || isMemberMutating) return;

    let freshFamily: ConvexFamilyDto;
    try {
      freshFamily = await queryFamily(props.familyId);
    } catch (error) {
      handleApiError(error);

      return;
    }

    setIsMemberMutating(true);
    const freshMembers = freshFamily.members ?? [];
    const updatedMemberIds = freshMembers
      .filter((m) => m.id !== memberId)
      .map((m) => m.id);
    const newHeadPatientId =
      freshFamily.headPatientId === memberId ? null : freshFamily.headPatientId;

    try {
      await manageMembers({
        familyId: props.familyId,
        memberPatientIds: updatedMemberIds,
        headPatientId: newHeadPatientId
      });
      toast.success(t('families.toast.memberUpdated'));
    } catch (error) {
      handleConvexError(error, {
        onUnknown: (unknown) => handleApiError(unknown)
      });
    } finally {
      setIsMemberMutating(false);
    }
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

    setIsMemberMutating(true);
    const freshMembers = freshFamily.members ?? [];
    try {
      await manageMembers({
        familyId: props.familyId,
        memberPatientIds: freshMembers.map((m) => m.id),
        headPatientId: memberId
      });
      toast.success(t('families.toast.memberUpdated'));
    } catch (error) {
      handleConvexError(error, {
        onUnknown: (unknown) => handleApiError(unknown)
      });
    } finally {
      setIsMemberMutating(false);
    }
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
      const freshMemberIds = new Set(
        freshMembers.map((m) => String(m.id))
      );
      const isMemberInCurrentFamily = freshMemberIds.has(String(patient.id));

      let patientFamilyId = patientFamilyMap[patient.id];

      if (patientFamilyId === undefined) {
        if (!convexClient) {
          return;
        }

        try {
          const patientDetail = (await convexClient.query(
            convexApi.patients.get,
            castConvexArgs<FunctionArgs<typeof convexApi.patients.get>>({
              patientId: patient.id
            })
          )) as PatientResponse;
          patientFamilyId = getPatientFamilyId(patientDetail);
        } catch (error) {
          handleApiError(error);

          return;
        }
      }

      const isMemberInOtherFamily =
        !!patientFamilyId && patientFamilyId !== currentFamilyId;

      if (isMemberInOtherFamily && patientFamilyId) {
        setIsMemberMutating(true);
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
          await manageMembers({
            familyId: patientFamilyId,
            memberPatientIds: remainingMemberIds,
            headPatientId: nextHeadPatientId
          });
          toast.success(t('families.toast.memberUpdated'));
        } catch (error) {
          handleConvexError(error, {
            onUnknown: (unknown) => handleApiError(unknown)
          });
        } finally {
          setIsMemberMutating(false);
        }

        return;
      }

      setIsMemberMutating(true);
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

      try {
        await manageMembers({
          familyId: currentFamilyId,
          memberPatientIds: updatedMemberIds,
          headPatientId: nextHeadPatientId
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
    [isMemberMutating, manageMembers, patientFamilyMap, props.familyId, t]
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

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        updateContentHeight();
      }
    });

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
              <HideOnMobileDialog>
                {canUpdate && (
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
                        <PlusIcon
                          className="size-4"
                          weight="bold"
                          aria-hidden="true"
                        />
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
                          onChange={(event) =>
                            setPatientSearch(event.target.value)
                          }
                          placeholder={`${t('families.dialog.searchPatientsPlaceholder')}\u2026`}
                          aria-label={t(
                            'families.dialog.searchPatientsPlaceholder'
                          )}
                          autoComplete="off"
                          spellCheck={false}
                          autoFocus={isAddPopoverOpen && canAutoFocus()}
                          className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
                        />
                        {isPatientPickerFetching && (
                          <SpinnerIcon
                            className="size-4 shrink-0 animate-spin text-text-tertiary"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div
                        ref={setPickerScrollElement}
                        onWheel={(event) => event.stopPropagation()}
                        className="max-h-64 min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
                      >
                        {isPatientPickerLoading ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
                            <SpinnerIcon
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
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
                          <>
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
                                    patientFamilyMap[item.id];
                                  const isAddedToCurrentFamily = memberIds.has(
                                    item.id
                                  );
                                  const isAddedToOtherFamily =
                                    !isAddedToCurrentFamily &&
                                    !!patientFamilyId &&
                                    patientFamilyId !== props.familyId;
                                  const isAdded =
                                    isAddedToCurrentFamily ||
                                    isAddedToOtherFamily;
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
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                  );
                                })}
                            </div>
                            {patientsQuery.isFetchingNextPage && (
                              <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                                <SpinnerIcon
                                  className="size-4 animate-spin"
                                  aria-hidden="true"
                                />
                                <span>{t('common.loading')}</span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </HideOnMobileDialog>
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
                  canUpdate={canUpdate}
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
  canUpdate: boolean;
  isFirst: boolean;
  onRemove: () => void;
  onSetAsHead: () => void;
}

function MemberRow(props: MemberRowProps) {
  const { t } = useTranslation();

  return (
    <div
      className={`flex w-full items-center gap-3 rounded-xl border border-border-default bg-background-base p-3 transition-colors hover:bg-background-surface ${!props.isFirst ? 'mt-3' : ''}`}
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
          <Badge
            variant="outline"
            className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400 shrink-0"
            icon={<CrownIcon weight="fill" className="text-amber-500" />}
          >
            {t('families.dialog.head')}
          </Badge>
        )}
        {props.canUpdate && !props.member.isHead && (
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
        {props.canUpdate && (
          <IconButton
            variant="ghost"
            size="equal"
            icon={TrashIcon}
            iconProps={{ className: 'size-4', weight: 'regular' }}
            tooltip={t('families.dialog.removeMember')}
            onClick={props.onRemove}
            className="size-8 text-text-tertiary hover:text-destructive hover:bg-destructive/10 active:bg-destructive/15"
          />
        )}
      </div>
    </div>
  );
}
