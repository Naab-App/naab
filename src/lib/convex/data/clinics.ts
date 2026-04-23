import { useAsyncRequest } from '@/lib/convex/async-request';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import { useMemo, useRef } from 'react';
import {
  api as convexApi,
  type ClinicListWithOwnerResponse,
  type ClinicsQueryOptions,
  type ConvexBranch,
  type ConvexClinicMemberRow,
  type CancelClinicInvitationRequest,
  type CancelClinicInvitationResponse,
  type CheckClinicSlugRequest,
  type CheckClinicSlugResponse,
  type CreateClinicRequest,
  type CreateClinicResponse,
  type CreateCurrencyConversionRequest,
  type CurrencyConversionBatchResponse,
  type DeleteClinicResponse,
  type EligibleOwner,
  type EligibleOwnersResponse,
  type GetActiveClinicMemberResponse,
  type GetActiveClinicMemberRoleResponse,
  type GetActiveClinicResponse,
  type GetActiveCurrencyConversionResponse,
  type HasClinicPermissionRequest,
  type HasClinicPermissionResponse,
  type InviteByCodeRequest,
  type InviteByCodeResponse,
  type LeaveClinicRequest,
  type LeaveClinicResponse,
  type ListClinicInvitationsResponse,
  type ListClinicStaffParams,
  type ListClinicStaffResponse,
  type ListUserInvitationsResponse,
  type SwitchClinicRequest,
  type SwitchClinicResponse,
  type TransferClinicOwnershipRequest,
  type TransferClinicOwnershipResponse,
  type UpdateClinicRequest,
  type UpdateClinicResponse
} from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { mapMemberRow, functions } from '@/lib/convex/data/requests/clinics';

function resolveClinicsQueryEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetClinics: (
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const data = useConvexQuery(
      convexApi.clinics.listForSelection,
      isEnabled ? {} : 'skip'
    ) as Awaited<ReturnType<typeof functions.getClinics>> | undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      isLoading,
    };
  },
  useGetClinicsWithOwner: (
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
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
      isLoading,
    };
  },
  useCreateClinic: (
    options?: MutationCallbacks<CreateClinicResponse, CreateClinicRequest, void>
  ) => {
    return useAsyncRequest({
      request: functions.createClinic,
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
    return useAsyncRequest({
      request: functions.updateClinic,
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
    return useAsyncRequest({
      request: functions.deleteClinic,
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
    return useAsyncRequest({
      request: functions.switchClinic,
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
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const doc = useConvexQuery(
      convexApi.clinics.get,
      isEnabled && active ? { clinicId: active.id } : 'skip'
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
      isLoading,
    };
  },
  useGetActiveCurrencyConversion: (
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const data = useConvexQuery(
      convexApi.currencyConversions.getActive,
      isEnabled ? {} : 'skip'
    ) as GetActiveCurrencyConversionResponse | null | undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data: data === undefined ? undefined : (data as GetActiveCurrencyConversionResponse | null),
      isLoading,
    };
  },
  useGetCurrencyConversion: (
    conversionId: string,
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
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
      isLoading,
    };
  },
  useCancelClinicInvitation: (
    options?: MutationCallbacks<
      CancelClinicInvitationResponse,
      CancelClinicInvitationRequest,
      void
    >
  ) => {
    return useAsyncRequest({
      request: functions.cancelClinicInvitation,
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
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const rows = useConvexQuery(
      convexApi.clinicMembers.list,
      isEnabled && active ? { clinicId: active.id } : 'skip'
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
      isLoading,
    };
  },
  useListUserInvitations: (
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const data = useConvexQuery(
      convexApi.invitations.listMine,
      isEnabled ? {} : 'skip'
    ) as ListUserInvitationsResponse | undefined;
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      isLoading,
    };
  },
  useGetActiveClinicMember: (
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const user = useConvexQuery(
      convexApi.users.getCurrentUser,
      isEnabled ? {} : 'skip'
    );
    const members = useConvexQuery(
      convexApi.clinicMembers.list,
      isEnabled && active ? { clinicId: active.id } : 'skip'
    ) as ConvexClinicMemberRow[] | undefined;

    const data = useMemo((): GetActiveClinicMemberResponse | undefined => {
      if (active === undefined || user === undefined || members === undefined) {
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
    }, [active, members, user]);
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      isLoading,
    };
  },
  useGetActiveClinicMemberRole: (
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveClinicsQueryEnabled(convexAuthedQuerySkip, enabled);
    const active = useConvexQuery(
      convexApi.clinics.getActive,
      isEnabled ? {} : 'skip'
    );
    const ctx = useConvexQuery(
      convexApi.clinicMembers.getContext,
      isEnabled && active ? { clinicId: active.id } : 'skip'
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
      isLoading,
    };
  },
  useListClinicStaff: (
    params?: ListClinicStaffParams,
    options?: ClinicsQueryOptions
  ) => {
    void params;
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<ListClinicStaffResponse | undefined>(
      undefined
    );
    const { enabled, staleWhileRevalidate } = options ?? {};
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
      isEnabled && active ? { clinicId: active.id } : 'skip'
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

    const showLastWhileRevalidating =
      staleWhileRevalidate === true;
    const display =
      data !== undefined
        ? data
        : showLastWhileRevalidating && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip || (isEnabled && display === undefined));

    return {
      data: display,
      isLoading,
    };
  },
  useLeaveClinic: (
    options?: MutationCallbacks<LeaveClinicResponse, LeaveClinicRequest, void>
  ) => {
    return useAsyncRequest({
      request: functions.leaveClinic,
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
    return useAsyncRequest({
      request: functions.checkClinicSlug,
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
    return useAsyncRequest({
      request: functions.hasClinicPermission,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  },
  useInviteByCode: (
    options?: MutationCallbacks<InviteByCodeResponse, InviteByCodeRequest, void>
  ) => {
    return useAsyncRequest({
      request: functions.inviteByCode,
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
    options?: ClinicsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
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
          .filter((o: EligibleOwner) => o.organizationId === active.id)
          .map(
            (o: EligibleOwner): EligibleOwner => ({
              id: o.id,
              userId: o.userId,
              name: o.name,
              email: o.email,
              image: o.image,
              organizationId: o.organizationId,
              organizationName: o.organizationName,
              role: o.role
            })
          )
      };
    }, [active, raw]);
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      isLoading,
    };
  },
  useTransferClinicOwnership: (
    options?: MutationCallbacks<
      TransferClinicOwnershipResponse,
      TransferClinicOwnershipRequest,
      void
    >
  ) => {
    return useAsyncRequest({
      request: functions.transferClinicOwnership,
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
    return useAsyncRequest({
      request: functions.createCurrencyConversion,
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
