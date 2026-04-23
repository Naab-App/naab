import { useMutation } from '@/lib/convex/mutation-state';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import { useMemo, useRef } from 'react';
import type { ConvexBranch, ConvexClinicMemberRow } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { GC_TIME, STALE_TIME } from '@/constants/common/cache-timing';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { mapMemberRow, functions } from '@/lib/convex/data/requests/clinics';
import type {
  CancelClinicInvitationRequest,
  CancelClinicInvitationResponse,
  CheckClinicSlugRequest,
  CheckClinicSlugResponse,
  ClinicListWithOwnerResponse,
  ClinicsQueryOptions,
  CreateClinicRequest,
  CreateClinicResponse,
  CreateCurrencyConversionRequest,
  CurrencyConversionBatchResponse,
  DeleteClinicResponse,
  EligibleOwnersResponse,
  GetActiveClinicMemberResponse,
  GetActiveClinicMemberRoleResponse,
  GetActiveClinicResponse,
  GetActiveCurrencyConversionResponse,
  HasClinicPermissionRequest,
  HasClinicPermissionResponse,
  InviteByCodeRequest,
  InviteByCodeResponse,
  LeaveClinicRequest,
  LeaveClinicResponse,
  ListClinicInvitationsResponse,
  ListClinicStaffParams,
  ListClinicStaffResponse,
  ListUserInvitationsResponse,
  TransferClinicOwnershipRequest,
  TransferClinicOwnershipResponse,
  SwitchClinicRequest,
  SwitchClinicResponse,
  UpdateClinicRequest,
  UpdateClinicResponse
} from '@/lib/convex/api';

function resolveClinicsQueryEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetClinics: (
    options?: ClinicsQueryOptions<
      Awaited<ReturnType<typeof functions.getClinics>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const data = useConvexQuery(
      convexApi.clinics.listForSelection,
      isEnabled ? {} : 'skip'
    ) as Awaited<ReturnType<typeof functions.getClinics>> | undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({ data: await functions.getClinics() }),
      ...rest
    };
  },
  useGetClinicsWithOwner: (
    options?: ClinicsQueryOptions<ClinicListWithOwnerResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const list = useConvexQuery(
      convexApi.clinics.listForSelection,
      isEnabled ? {} : 'skip'
    );
    const data = useMemo((): ClinicListWithOwnerResponse | undefined => {
      if (list === undefined) {
        return undefined;
      }

      return list.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        logo: c.logo,
        ownerName: null,
        createdAt: new Date(0).toISOString(),
        hasAccess: c.hasAccess,
        isTrialExpired: c.isTrialExpired
      }));
    }, [list]);
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || list === undefined);

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({ data: await functions.getClinicsWithOwner() }),
      ...rest
    };
  },
  useCreateClinic: (
    options?: MutationCallbacks<CreateClinicResponse, CreateClinicRequest, void>
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'create'] as const,
      mutationFn: functions.createClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },
  useUpdateClinic: (
    options?: MutationCallbacks<UpdateClinicResponse, UpdateClinicRequest, void>
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'update'] as const,
      mutationFn: functions.updateClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },
  useDeleteClinic: (
    options?: MutationCallbacks<DeleteClinicResponse, string, void>
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'delete'] as const,
      mutationFn: functions.deleteClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },
  useSwitchClinic: (
    options?: MutationCallbacks<SwitchClinicResponse, SwitchClinicRequest, void>
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'switch'] as const,
      mutationFn: functions.switchClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },
  useGetActiveClinic: (
    options?: ClinicsQueryOptions<GetActiveClinicResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const doc = useConvexQuery(
      convexApi.clinics.get,
      isEnabled && active ? {} : 'skip'
    );
    const branchRows = useConvexQuery(
      convexApi.branches.list,
      isEnabled && active ? { clinicId: active.id } : 'skip'
    ) as ConvexBranch[] | undefined;

    const data = useMemo((): GetActiveClinicResponse | undefined => {
      if (active === undefined || doc === undefined || branchRows === undefined) {
        return undefined;
      }
      if (active === null) {
        return undefined;
      }
      const branches: ConvexBranch[] = Array.isArray(branchRows) ? branchRows : [];
      const mappedBranches = branches.map((b) => ({
        id: b.id,
        name: b.name,
        code: b.code,
        isMain: b.isMain
      }));

      return {
        id: String(doc._id),
        name: doc.name,
        slug: doc.slug,
        logo: doc.logo ?? null,
        currency: (doc.currency === 'USD' || doc.currency === 'ILS'
          ? doc.currency
          : 'ILS') as 'ILS' | 'USD',
        branchesCount: mappedBranches.length,
        branches: mappedBranches
      } as GetActiveClinicResponse;
    }, [active, branchRows, doc]);
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        active === undefined ||
        (active && (doc === undefined || branchRows === undefined)));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({ data: await functions.getActiveClinic() }),
      ...rest
    };
  },
  useGetActiveCurrencyConversion: (
    options?: ClinicsQueryOptions<GetActiveCurrencyConversionResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const data = useConvexQuery(
      convexApi.currencyConversions.getActive,
      isEnabled ? {} : 'skip'
    ) as GetActiveCurrencyConversionResponse | null | undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data: data === undefined ? undefined : (data as GetActiveCurrencyConversionResponse | null),
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getActiveCurrencyConversion()
      }),
      ...rest
    };
  },
  useGetCurrencyConversion: (
    conversionId: string,
    options?: ClinicsQueryOptions<CurrencyConversionBatchResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled =
      Boolean(conversionId) &&
      resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const data = useConvexQuery(
      convexApi.currencyConversions.get,
      isEnabled && conversionId ? { conversionId } : 'skip'
    ) as CurrencyConversionBatchResponse | undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getCurrencyConversion(conversionId)
      }),
      ...rest
    };
  },
  useCancelClinicInvitation: (
    options?: MutationCallbacks<
      CancelClinicInvitationResponse,
      CancelClinicInvitationRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'cancel-invitation'] as const,
      mutationFn: functions.cancelClinicInvitation,
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      }
    });
  },
  useListClinicInvitations: (
    options?: ClinicsQueryOptions<ListClinicInvitationsResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const rows = useConvexQuery(
      convexApi.clinicMembers.list,
      isEnabled && active ? {} : 'skip'
    ) as ConvexClinicMemberRow[] | undefined;

    const data = useMemo((): ListClinicInvitationsResponse | undefined => {
      if (active === undefined || rows === undefined) {
        return undefined;
      }
      if (!active) {
        return { invitations: [] };
      }
      const pending = rows
        .filter((r) => r.status === 'pending')
        .map((r) => mapMemberRow(r, active.id).invite)
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      return { invitations: pending } as ListClinicInvitationsResponse;
    }, [active, rows]);
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.listClinicInvitations()
      }),
      ...rest
    };
  },
  useListUserInvitations: (
    options?: ClinicsQueryOptions<ListUserInvitationsResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const data = useConvexQuery(
      convexApi.invitations.listMine,
      isEnabled ? {} : 'skip'
    ) as ListUserInvitationsResponse | undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.listUserInvitations()
      }),
      ...rest
    };
  },
  useGetActiveClinicMember: (
    options?: ClinicsQueryOptions<GetActiveClinicMemberResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const user = useConvexQuery(
      convexApi.users.getCurrentUser,
      isEnabled ? {} : 'skip'
    );
    const members = useConvexQuery(
      convexApi.clinicMembers.list,
      isEnabled ? {} : 'skip'
    ) as ConvexClinicMemberRow[] | undefined;

    const data = useMemo((): GetActiveClinicMemberResponse | undefined => {
      if (user === undefined || members === undefined) {
        return undefined;
      }
      if (user === null) {
        return undefined;
      }
      const row = members.find((m) => m.userId === user._id);
      if (!row) {
        return undefined;
      }
      const u = row.user;

      return {
        id: String(row.memberId),
        userId: String(row.userId),
        role: row.role ?? 'member',
        user: {
          id: String(u?._id ?? row.userId),
          name: u
            ? [u.firstName, u.lastName].filter(Boolean).join(' ').trim() ||
              u.name ||
              ''
            : '',
          email: u?.email ?? '',
          image: u?.image ?? null
        }
      } as GetActiveClinicMemberResponse;
    }, [members, user]);
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getActiveClinicMember()
      }),
      ...rest
    };
  },
  useGetActiveClinicMemberRole: (
    options?: ClinicsQueryOptions<GetActiveClinicMemberRoleResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const ctx = useConvexQuery(
      convexApi.clinicMembers.getContext,
      isEnabled && active ? {} : 'skip'
    );

    const data = useMemo(():
      | GetActiveClinicMemberRoleResponse
      | undefined => {
      if (active === undefined || ctx === undefined) {
        return undefined;
      }
      if (active === null) {
        return {};
      }

      return {
        role: ctx.role as 'owner' | 'admin' | 'member'
      };
    }, [active, ctx]);
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip || active === undefined || ctx === undefined);

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getActiveClinicMemberRole()
      }),
      ...rest
    };
  },
  useListClinicStaff: (
    params?: ListClinicStaffParams,
    options?: ClinicsQueryOptions<ListClinicStaffResponse>
  ) => {
    void params;
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<ListClinicStaffResponse | undefined>(
      undefined
    );
    const { enabled, placeholderData, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const rows = useConvexQuery(
      convexApi.clinicMembers.list,
      isEnabled && active ? {} : 'skip'
    ) as ConvexClinicMemberRow[] | undefined;

    const data = useMemo((): ListClinicStaffResponse | undefined => {
      if (active === undefined || rows === undefined) {
        return undefined;
      }
      if (!active) {
        return { members: [], invitations: [], meta: undefined };
      }
      const members: ListClinicStaffResponse['members'] = [];
      const invitations: ListClinicStaffResponse['invitations'] = [];
      for (const row of rows) {
        const m = mapMemberRow(row, active.id);
        if (m.invite) {
          invitations.push(m.invite);
        } else if (m.staff) {
          members.push(m.staff);
        }
      }

      return { members, invitations, meta: undefined } as ListClinicStaffResponse;
    }, [active, rows]);

    if (data !== undefined) {
      previousDataRef.current = data;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const display =
      data !== undefined
        ? data
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip || (isEnabled && display === undefined));

    return {
      data: display,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.listClinicStaff(params)
      }),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      ...rest
    };
  },
  useLeaveClinic: (
    options?: MutationCallbacks<LeaveClinicResponse, LeaveClinicRequest, void>
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'leave'] as const,
      mutationFn: functions.leaveClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },
  useCheckClinicSlug: (
    options?: MutationCallbacks<
      CheckClinicSlugResponse,
      CheckClinicSlugRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'check-slug'] as const,
      mutationFn: functions.checkClinicSlug,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  },
  useHasClinicPermission: (
    options?: MutationCallbacks<
      HasClinicPermissionResponse,
      HasClinicPermissionRequest | undefined,
      void
    >
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'has-permission'] as const,
      mutationFn: functions.hasClinicPermission,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  },
  useInviteByCode: (
    options?: MutationCallbacks<InviteByCodeResponse, InviteByCodeRequest, void>
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'invite-by-code'] as const,
      mutationFn: functions.inviteByCode,
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      }
    });
  },
  useGetEligibleOwners: (
    options?: ClinicsQueryOptions<EligibleOwnersResponse>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...rest } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const raw = useConvexQuery(
      convexApi.accountDeletion.getEligibleOwners,
      isEnabled ? {} : 'skip'
    );

    const data = useMemo((): EligibleOwnersResponse | undefined => {
      if (active === undefined || raw === undefined) {
        return undefined;
      }
      if (!active) {
        return { owners: [] };
      }
      return {
        owners: raw.owners
          .filter((o) => o.organizationId === active.id)
          .map((o) => ({
            id: o.id,
            userId: o.userId,
            name: o.name,
            email: o.email,
            image: o.image,
            organizationId: o.organizationId,
            organizationName: o.organizationName,
            role: o.role
          }))
      };
    }, [active, raw]);
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({ data: await functions.getEligibleOwners() }),
      ...rest
    };
  },
  useTransferClinicOwnership: (
    options?: MutationCallbacks<
      TransferClinicOwnershipResponse,
      TransferClinicOwnershipRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'transfer-ownership', 'transfer'] as const,
      mutationFn: functions.transferClinicOwnership,
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: options?.onError,
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },
  useCreateCurrencyConversion: (
    options?: MutationCallbacks<
      CurrencyConversionBatchResponse,
      CreateCurrencyConversionRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: ['clinics', 'currency-conversion', 'create'] as const,
      mutationFn: functions.createCurrencyConversion,
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      }
    });
  }
};

export const clinics = hooks;
