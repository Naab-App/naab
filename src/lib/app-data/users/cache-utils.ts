import type { QueryClient } from '@/lib/react-query-compat';
import { auth } from '../auth/index';
import { dentistsKeys } from '../dentists/keys';
import { visitsKeys } from '../visits/keys';
import { usersKeys } from './keys';
import type { AccountInfoResponse, UpdateUserRequest } from './types';

type QueryDataSnapshot = Array<[readonly unknown[], unknown]>;

interface SessionData {
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      image: string | null;
      emailVerified: boolean;
      createdAt: string;
      updatedAt: string;
    };
    session: unknown;
  } | null;
  error: unknown;
}

export interface UserOptimisticContext {
  previousAccountInfo: AccountInfoResponse | undefined;
  previousSession: SessionData | undefined;
  previousDentistQueries: QueryDataSnapshot;
  previousVisitListQueries: QueryDataSnapshot;
  previousVisitDetailQueries: QueryDataSnapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function mapWithChangeDetection<T>(items: T[], updater: (item: T) => T): T[] {
  let didChange = false;
  const nextItems = items.map((item) => {
    const nextItem = updater(item);
    if (nextItem !== item) {
      didChange = true;
    }

    return nextItem;
  });

  return didChange ? nextItems : items;
}

function updateDentistItemUserName(
  item: unknown,
  userId: string,
  nextName: string
): unknown {
  if (!isRecord(item)) return item;

  const user = isRecord(item.user) ? item.user : null;
  const itemUserId = typeof item.userId === 'string' ? item.userId : undefined;
  const nestedUserId = typeof user?.id === 'string' ? user.id : undefined;
  const matchesUser = itemUserId === userId || nestedUserId === userId;

  if (!matchesUser || !user || user.name === nextName) {
    return item;
  }

  return {
    ...item,
    user: {
      ...user,
      name: nextName
    }
  };
}

function updateDentistsQueryData(
  queryData: unknown,
  userId: string,
  nextName: string
): unknown {
  if (queryData === undefined) return queryData;

  if (Array.isArray(queryData)) {
    return mapWithChangeDetection(queryData, (item) =>
      updateDentistItemUserName(item, userId, nextName)
    );
  }

  if (!isRecord(queryData)) return queryData;

  const pages = queryData.pages;
  if (Array.isArray(pages)) {
    const nextPages = mapWithChangeDetection(pages, (page) => {
      if (!isRecord(page)) return page;

      const pageData = page.data;
      if (!Array.isArray(pageData)) return page;

      const nextPageData = mapWithChangeDetection(pageData, (item) =>
        updateDentistItemUserName(item, userId, nextName)
      );
      if (nextPageData === pageData) return page;

      return {
        ...page,
        data: nextPageData
      };
    });

    if (nextPages !== pages) {
      return {
        ...queryData,
        pages: nextPages
      };
    }
  }

  const data = queryData.data;
  if (Array.isArray(data)) {
    const nextData = mapWithChangeDetection(data, (item) =>
      updateDentistItemUserName(item, userId, nextName)
    );
    if (nextData === data) return queryData;

    return {
      ...queryData,
      data: nextData
    };
  }

  return updateDentistItemUserName(queryData, userId, nextName);
}

function collectDentistIdsForUser(
  queries: QueryDataSnapshot,
  userId: string
): Set<string> {
  const dentistIds = new Set<string>();

  const visitRecord = (value: unknown) => {
    if (!isRecord(value)) return;

    const user = isRecord(value.user) ? value.user : null;
    const itemUserId =
      typeof value.userId === 'string' ? value.userId : undefined;
    const nestedUserId = typeof user?.id === 'string' ? user.id : undefined;
    const itemId = typeof value.id === 'string' ? value.id : undefined;

    if (itemId && (itemUserId === userId || nestedUserId === userId)) {
      dentistIds.add(itemId);
    }
  };

  const traverse = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(traverse);

      return;
    }

    if (!isRecord(value)) return;

    if (Array.isArray(value.pages)) {
      value.pages.forEach(traverse);
    }

    if (Array.isArray(value.data)) {
      value.data.forEach(traverse);

      return;
    }

    visitRecord(value);
  };

  for (const [, queryData] of queries) {
    traverse(queryData);
  }

  return dentistIds;
}

function updateVisitDentistName(
  visit: unknown,
  dentistIds: Set<string>,
  nextName: string
): unknown {
  if (!isRecord(visit)) return visit;

  const dentistId =
    typeof visit.dentistId === 'string' ? visit.dentistId : undefined;
  if (!dentistId || !dentistIds.has(dentistId)) {
    return visit;
  }

  if (visit.dentistName === nextName) {
    return visit;
  }

  return {
    ...visit,
    dentistName: nextName
  };
}

function updateVisitListQueryData(
  queryData: unknown,
  dentistIds: Set<string>,
  nextName: string
): unknown {
  if (!isRecord(queryData)) return queryData;

  const visits = queryData.data;
  if (!Array.isArray(visits)) return queryData;

  const nextVisits = mapWithChangeDetection(visits, (visit) =>
    updateVisitDentistName(visit, dentistIds, nextName)
  );
  if (nextVisits === visits) return queryData;

  return {
    ...queryData,
    data: nextVisits
  };
}

function applyUpdatesToQueries(
  queries: QueryDataSnapshot,
  updater: (queryData: unknown) => unknown,
  setQueryData: (queryKey: readonly unknown[], queryData: unknown) => void
): void {
  for (const [queryKey, queryData] of queries) {
    const nextData = updater(queryData);
    if (nextData !== queryData) {
      setQueryData(queryKey, nextData);
    }
  }
}

function restoreQueries(
  queries: QueryDataSnapshot,
  setQueryData: (queryKey: readonly unknown[], queryData: unknown) => void
): void {
  for (const [queryKey, queryData] of queries) {
    setQueryData(queryKey, queryData);
  }
}

export async function onMutateUserAction(
  queryClient: QueryClient
): Promise<UserOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: usersKeys.accountInfo });

  const previousAccountInfo = queryClient.getQueryData<AccountInfoResponse>(
    usersKeys.accountInfo
  );

  return {
    previousAccountInfo,
    previousSession: undefined,
    previousDentistQueries: [],
    previousVisitListQueries: [],
    previousVisitDetailQueries: []
  };
}

export async function onMutateUpdateUser(
  queryClient: QueryClient,
  updates: UpdateUserRequest | undefined
): Promise<UserOptimisticContext> {
  await Promise.all([
    queryClient.cancelQueries({ queryKey: usersKeys.accountInfo }),
    queryClient.cancelQueries({ queryKey: auth.keys.getSession }),
    queryClient.cancelQueries({ queryKey: dentistsKeys.all }),
    queryClient.cancelQueries({ queryKey: visitsKeys.lists() }),
    queryClient.cancelQueries({ queryKey: visitsKeys.details() })
  ]);

  const previousAccountInfo = queryClient.getQueryData<AccountInfoResponse>(
    usersKeys.accountInfo
  );
  const previousSession = queryClient.getQueryData<SessionData>(
    auth.keys.getSession
  );
  const previousDentistQueries = queryClient.getQueriesData({
    queryKey: dentistsKeys.all
  });
  const previousVisitListQueries = queryClient.getQueriesData({
    queryKey: visitsKeys.lists()
  });
  const previousVisitDetailQueries = queryClient.getQueriesData({
    queryKey: visitsKeys.details()
  });

  if (previousAccountInfo && updates) {
    queryClient.setQueryData<AccountInfoResponse>(usersKeys.accountInfo, {
      ...previousAccountInfo,
      user: {
        ...previousAccountInfo.user,
        ...(updates.name !== undefined && { name: updates.name }),
        ...(updates.image !== undefined && {
          image: updates.image ?? undefined
        })
      }
    });
  }

  if (previousSession?.data?.user && updates?.name !== undefined) {
    queryClient.setQueryData<SessionData>(auth.keys.getSession, {
      ...previousSession,
      data: {
        ...previousSession.data,
        user: {
          ...previousSession.data.user,
          name: updates.name
        }
      }
    });
  }

  const nextName = updates?.name;

  if (nextName !== undefined) {
    const currentUserId = previousSession?.data?.user?.id;

    if (currentUserId) {
      const setQueryData = queryClient.setQueryData.bind(queryClient);

      applyUpdatesToQueries(
        previousDentistQueries,
        (queryData) =>
          updateDentistsQueryData(queryData, currentUserId, nextName),
        setQueryData
      );

      const dentistIds = collectDentistIdsForUser(
        previousDentistQueries,
        currentUserId
      );

      if (dentistIds.size > 0) {
        applyUpdatesToQueries(
          previousVisitListQueries,
          (queryData) =>
            updateVisitListQueryData(queryData, dentistIds, nextName),
          setQueryData
        );

        applyUpdatesToQueries(
          previousVisitDetailQueries,
          (queryData) =>
            updateVisitDentistName(queryData, dentistIds, nextName),
          setQueryData
        );
      }
    }
  }

  return {
    previousAccountInfo,
    previousSession,
    previousDentistQueries,
    previousVisitListQueries,
    previousVisitDetailQueries
  };
}

export function onErrorUser(
  queryClient: QueryClient,
  context: UserOptimisticContext | undefined
): void {
  if (context?.previousAccountInfo) {
    queryClient.setQueryData(
      usersKeys.accountInfo,
      context.previousAccountInfo
    );
  }
  if (context?.previousSession) {
    queryClient.setQueryData(auth.keys.getSession, context.previousSession);
  }

  const setQueryData = queryClient.setQueryData.bind(queryClient);
  restoreQueries(context?.previousDentistQueries ?? [], setQueryData);
  restoreQueries(context?.previousVisitListQueries ?? [], setQueryData);
  restoreQueries(context?.previousVisitDetailQueries ?? [], setQueryData);
}

export function onSettledUser(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
  queryClient.invalidateQueries({ queryKey: usersKeys.all });
}
