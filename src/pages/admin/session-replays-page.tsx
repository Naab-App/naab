import { useQuery } from '@tanstack/react-query';
import type { eventWithTime } from '@rrweb/types';
import { Link, getRouteApi } from '@tanstack/react-router';
import { EventType, Replayer } from 'rrweb';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/api';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useDebounce } from '@/hooks/common/use-debounce';
import { formatDateTime } from '@/utils/common/date-format';
import { cn } from '@/utils/common/cn';

const routeApi = getRouteApi('/admin');

function formatReplayDurationMs(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) {
    return `${s}s`;
  }
  const m = Math.floor(s / 60);
  const r = s % 60;

  return `${m}m ${r}s`;
}

function formatReplaySizeBytes(bytes: number, t: (key: string) => string): string {
  if (bytes < 1024) {
    return `${bytes} ${t('common.fileSize.B')}`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} ${t('common.fileSize.KB')}`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} ${t('common.fileSize.MB')}`;
}

function extractReplayEvents(payload: unknown): eventWithTime[] | null {
  if (Array.isArray(payload)) {
    return payload as eventWithTime[];
  }
  if (
    payload &&
    typeof payload === 'object' &&
    'events' in payload &&
    Array.isArray((payload as { events: unknown }).events)
  ) {
    return (payload as { events: eventWithTime[] }).events;
  }

  return null;
}

const DEFAULT_REPLAY_VIEWPORT = { width: 1280, height: 720 };

function prepareReplayerEvents(events: eventWithTime[]): eventWithTime[] {
  const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);
  const hasMeta = sorted.some((e) => e.type === EventType.Meta);
  const firstTs = sorted[0]?.timestamp ?? 0;

  const patched = sorted.map((e) => {
    if (e.type !== EventType.Meta) {
      return e;
    }
    const d = e.data as { href?: string; width?: number; height?: number };
    const width =
      typeof d.width === 'number' && d.width > 0
        ? d.width
        : DEFAULT_REPLAY_VIEWPORT.width;
    const height =
      typeof d.height === 'number' && d.height > 0
        ? d.height
        : DEFAULT_REPLAY_VIEWPORT.height;

    return {
      ...e,
      data: {
        href: typeof d.href === 'string' ? d.href : '',
        width,
        height
      }
    } as eventWithTime;
  });

  if (hasMeta) {
    return patched;
  }

  const syntheticMeta = {
    type: EventType.Meta,
    data: {
      href: '',
      width: DEFAULT_REPLAY_VIEWPORT.width,
      height: DEFAULT_REPLAY_VIEWPORT.height
    },
    timestamp: firstTs > 0 ? firstTs - 1 : 0
  } as eventWithTime;

  return [syntheticMeta, ...patched];
}

export function SessionReplaysPage() {
  const { t, i18n } = useTranslation();
  const navigate = routeApi.useNavigate();
  const search = routeApi.useSearch();
  const page = search.page ?? 1;
  const [searchInput, setSearchInput] = useState(search.search ?? '');
  const debouncedSearch = useDebounce(searchInput, 400);

  useEffect(() => {
    setSearchInput(search.search ?? '');
  }, [search.search]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    const urlVal = (search.search ?? '').trim();
    if (trimmed === urlVal) {
      return;
    }
    void navigate({
      search: (prev) => ({
        ...prev,
        search: trimmed.length > 0 ? trimmed : undefined,
        page: 1
      })
    });
  }, [debouncedSearch, navigate, search.search]);

  useEffect(() => {
    const app = t('common.appName');
    document.title = `${t('admin.replays.documentTitle')} | ${app}`;
  }, [t]);

  const listParams = useMemo(
    () => ({
      page,
      limit: 20,
      search: search.search?.trim() || undefined
    }),
    [page, search.search]
  );

  const listQuery = api.bugReports.hooks.useGetBugReports(listParams);

  const reportId = search.reportId;
  const detailQuery = api.bugReports.hooks.useGetBugReport(reportId ?? '');

  const replayUrlQuery = api.bugReports.hooks.useGetBugReportReplayUrl(
    reportId ?? ''
  );

  const replayUrl = replayUrlQuery.data?.url;

  const replayPayloadQuery = useQuery({
    queryKey: ['bug-reports', 'replay-json', reportId ?? '', replayUrl ?? ''],
    queryFn: async () => {
      if (!replayUrl) {
        throw new Error('missing replay url');
      }
      const res = await fetch(replayUrl);
      if (!res.ok) {
        throw new Error('replay fetch failed');
      }

      return res.json() as unknown;
    },
    enabled: Boolean(reportId && replayUrl && replayUrlQuery.isSuccess),
    staleTime: 0,
    gcTime: 0
  });

  const events = useMemo(
    () =>
      replayPayloadQuery.data
        ? extractReplayEvents(replayPayloadQuery.data)
        : null,
    [replayPayloadQuery.data]
  );

  const preparedReplayEvents = useMemo(
    () => (events?.length ? prepareReplayerEvents(events) : null),
    [events]
  );

  const replayHostRef = useRef<HTMLDivElement>(null);
  const replayerRef = useRef<Replayer | null>(null);

  useLayoutEffect(() => {
    if (!preparedReplayEvents?.length || !replayHostRef.current) {
      return;
    }
    replayerRef.current?.destroy();
    replayerRef.current = new Replayer(preparedReplayEvents, {
      root: replayHostRef.current,
      useVirtualDom: false
    });
    replayerRef.current.play();
    const iframe = replayerRef.current.iframe;
    iframe.style.maxWidth = '100%';

    return () => {
      replayerRef.current?.destroy();
      replayerRef.current = null;
    };
  }, [preparedReplayEvents]);

  const handleSelectRow = useCallback(
    (id: string) => {
      void navigate({
        search: (prev) => ({
          ...prev,
          reportId: id
        })
      });
    },
    [navigate]
  );

  const pagination = listQuery.data?.meta;
  const totalPages = pagination?.totalPages ?? 1;

  const setPage = useCallback(
    (nextPage: number) => {
      void navigate({
        search: (prev) => ({
          ...prev,
          page: nextPage
        })
      });
    },
    [navigate]
  );

  const locale = i18n.language === 'ar' ? 'ar' : 'en';

  const listTableContent: ReactNode = (() => {
    if (listQuery.isLoading) {
      return (
        <p className="text-muted-foreground text-sm">{t('common.loading')}</p>
      );
    }
    if (listQuery.isError) {
      return (
        <p className="text-destructive text-sm">{t('errors.default')}</p>
      );
    }
    if ((listQuery.data?.data ?? []).length === 0) {
      return (
        <p className="text-muted-foreground text-sm">{t('common.noResults')}</p>
      );
    }

    return (
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.replays.columns.title')}</TableHead>
              <TableHead>{t('admin.replays.columns.reporter')}</TableHead>
              <TableHead>{t('admin.replays.columns.recordedAt')}</TableHead>
              <TableHead>{t('admin.replays.columns.duration')}</TableHead>
              <TableHead>{t('admin.replays.columns.events')}</TableHead>
              <TableHead>{t('admin.replays.columns.size')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(listQuery.data?.data ?? []).map((row) => (
              <TableRow
                key={row.id}
                className={cn(
                  'cursor-pointer',
                  reportId === row.id && 'bg-muted/60'
                )}
                onClick={() => handleSelectRow(row.id)}
              >
                <TableCell className="max-w-[200px] truncate font-medium">
                  {row.title}
                </TableCell>
                <TableCell className="max-w-[200px] truncate">
                  {row.reportedByName}
                </TableCell>
                <TableCell className="whitespace-nowrap text-sm">
                  {formatDateTime(locale, row.recordedAt)}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatReplayDurationMs(row.durationMs)}
                </TableCell>
                <TableCell>{row.eventCount}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatReplaySizeBytes(row.replaySizeBytes, t)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  })();

  const paginationBar: ReactNode = pagination ? (
    <div className="text-muted-foreground flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span>
        {t('admin.replays.pagination.total', {
          total: pagination.total
        })}
      </span>
      <span>
        {t('admin.replays.pagination.pageOf', {
          page: pagination.page,
          totalPages: pagination.totalPages
        })}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || listQuery.isFetching}
          onClick={() => setPage(page - 1)}
        >
          {t('admin.replays.pagination.previous')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages || listQuery.isFetching}
          onClick={() => setPage(page + 1)}
        >
          {t('admin.replays.pagination.next')}
        </Button>
      </div>
    </div>
  ) : null;

  const detailPanel: ReactNode = (() => {
    if (!reportId) {
      return (
        <p className="text-muted-foreground text-sm">
          {t('admin.replays.detail.noReplaySelected')}
        </p>
      );
    }
    if (detailQuery.isLoading) {
      return (
        <p className="text-muted-foreground text-sm">{t('common.loading')}</p>
      );
    }
    if (detailQuery.isError || !detailQuery.data) {
      return (
        <p className="text-destructive text-sm">{t('errors.default')}</p>
      );
    }
    const d = detailQuery.data;
    const replayStatus: ReactNode = (() => {
      if (
        replayPayloadQuery.isLoading ||
        replayUrlQuery.isLoading ||
        replayUrlQuery.isFetching
      ) {
        return (
          <p className="text-muted-foreground text-sm">
            {t('admin.replays.detail.loadingReplay')}
          </p>
        );
      }
      if (replayPayloadQuery.isError || !events?.length) {
        return (
          <p className="text-destructive text-sm">
            {t('admin.replays.detail.replayError')}
          </p>
        );
      }

      return (
        <div
          ref={replayHostRef}
          className="bg-muted/30 border-border min-h-[360px] w-full overflow-hidden rounded-md border"
        />
      );
    })();

    return (
      <>
        <dl className="grid gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">
              {t('admin.replays.columns.title')}
            </dt>
            <dd className="font-medium">{d.title}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">
              {t('admin.replays.columns.reporter')}
            </dt>
            <dd>{d.reportedByName}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">
              {t('admin.replays.detail.reporterEmail')}
            </dt>
            <dd>{d.reportedByEmail}</dd>
          </div>
          {d.description ? (
            <div>
              <dt className="text-muted-foreground">
                {t('admin.replays.detail.description')}
              </dt>
              <dd className="whitespace-pre-wrap">{d.description}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-muted-foreground">
              {t('admin.replays.detail.url')}
            </dt>
            <dd className="break-all">{d.currentUrl}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">
              {t('admin.replays.detail.userAgent')}
            </dt>
            <dd className="break-all text-xs">{d.userAgent}</dd>
          </div>
        </dl>
        <div className="space-y-2">
          <p className="font-medium text-sm">{t('admin.replays.detail.replay')}</p>
          {replayStatus}
        </div>
      </>
    );
  })();

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 p-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {t('admin.replays.title')}
            </h1>
            <p className="text-muted-foreground text-sm">
              {t('admin.replays.subtitle')}
            </p>
          </div>
          <Link
            to="/"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'inline-flex'
            )}
          >
            {t('admin.replays.backToApp')}
          </Link>
        </header>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="min-w-0">
            <CardHeader className="space-y-4">
              <CardTitle className="text-lg">
                {t('common.search')}
              </CardTitle>
              <Input
                placeholder={t('admin.replays.searchPlaceholder')}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </CardHeader>
            <CardContent className="space-y-4">
              {listTableContent}
              {paginationBar}
            </CardContent>
          </Card>
          <Card className="min-h-[480px] min-w-0">
            <CardHeader>
              <CardTitle className="text-lg">
                {t('admin.replays.detail.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">{detailPanel}</CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
