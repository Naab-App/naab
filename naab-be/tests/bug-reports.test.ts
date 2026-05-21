import { describe, expect, test } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import type { Doc, Id } from '../convex/_generated/dataModel';
import {
  buildNotionBugReportPagePayload,
  NOTION_BUG_REPORT_PAGE_ICON,
  buildReplayPageUrl,
  type NotionBugReportsEnv
} from '../convex/model/bugReports/notion';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  makeTest
} from './helpers';

type Test = ReturnType<typeof makeTest>;
type ClinicBootstrap = Awaited<ReturnType<typeof bootstrapClinic>>;

const NOTION_ENV_KEYS = [
  'NAAB_PUBLIC_APP_URL',
  'NOTION_BUG_REPORTS_TOKEN',
  'NOTION_BUG_REPORTS_DATABASE_ID'
] as const;

const TEST_NOTION_ENV: NotionBugReportsEnv = {
  token: 'test-token',
  databaseId: 'notion-db',
  appUrl: 'https://app.naab.test/',
  defaultStatus: 'Backlog',
  defaultPriority: 'P2 (Medium)',
  defaultEnvironment: 'Test'
};

const DEFAULT_METADATA = { browser: 'chrome', viewportWidth: 1440 };
const REPLAY_EXT: Record<string, string> = {
  'application/json': 'json',
  'application/gzip': 'gz',
  'application/x-gzip': 'gz'
};

async function withNotionEnv<T>(
  env: Partial<Record<(typeof NOTION_ENV_KEYS)[number], string | undefined>>,
  run: () => Promise<T>
): Promise<T> {
  const previous = new Map(
    NOTION_ENV_KEYS.map((key) => [key, process.env[key]] as const)
  );
  for (const key of NOTION_ENV_KEYS) {
    const value = env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await run();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

function storeReplay(body: string, contentType = 'application/json'): string {
  const extension = REPLAY_EXT[contentType] ?? 'txt';
  return `tests/replays/${crypto.randomUUID()}-${body.length}.${extension}`;
}

async function getBugReport(t: Test, id: Id<'bugReports'>) {
  return await t.run((ctx) => ctx.db.get(id));
}

async function createBugReport(
  owner: ClinicBootstrap['owner'],
  clinicId: string,
  storageId: string,
  overrides?: Partial<{
    title: string;
    description: string | null;
    currentUrl: string;
    userAgent: string;
    recordedAt: string;
    durationMs: number;
    eventCount: number;
    replayContentType:
      | 'application/json'
      | 'application/gzip'
      | 'application/x-gzip';
    replaySizeBytes: number;
    metadata: Record<string, unknown>;
  }>
) {
  return await owner.authed.mutation(api.bugReports.create, {
    clinicId,
    title: overrides?.title ?? 'Sidebar drag bug',
    description: overrides?.description ?? 'Dragging a card breaks the page',
    currentUrl:
      overrides?.currentUrl ?? 'http://localhost:3000/patients/test-id',
    userAgent:
      overrides?.userAgent ?? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    recordedAt: overrides?.recordedAt ?? '2026-04-21T18:00:00.000Z',
    durationMs: overrides?.durationMs ?? 42_000,
    eventCount: overrides?.eventCount ?? 65,
    storageId,
    replayContentType: overrides?.replayContentType ?? 'application/json',
    replaySizeBytes: overrides?.replaySizeBytes ?? 1024,
    metadata: overrides?.metadata ?? DEFAULT_METADATA
  });
}

async function createTextOnlyBugReport(
  owner: ClinicBootstrap['owner'],
  clinicId: string,
  overrides?: Partial<{ title: string; currentUrl: string }>
) {
  return await owner.authed.mutation(api.bugReports.create, {
    clinicId,
    title: overrides?.title ?? 'No recording',
    description: null,
    currentUrl: overrides?.currentUrl ?? 'http://localhost:3000/patients/foo',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    recordedAt: '2026-04-21T18:00:00.000Z',
    durationMs: 0,
    eventCount: 0
  });
}

async function bootstrapOtherClinic(
  t: Test,
  options: { email: string; name: string; clinicName: string; slug: string }
) {
  const owner = await createAuthedUser(t, {
    email: options.email,
    name: options.name
  });
  const { clinicId } = await owner.authed.mutation(api.clinics.create, {
    name: options.clinicName,
    slug: options.slug
  });
  return { owner, clinicId };
}

function notionPayload(
  report: Doc<'bugReports'> | null,
  reporterNotionUserId?: string
) {
  return buildNotionBugReportPagePayload(
    report as Doc<'bugReports'>,
    'Alpha Clinic',
    TEST_NOTION_ENV,
    reporterNotionUserId
  );
}

function hasParagraphLink(
  payload: ReturnType<typeof buildNotionBugReportPagePayload>,
  url: string
): boolean {
  return payload.children.some(
    (block) =>
      block.type === 'paragraph' &&
      block.paragraph.rich_text.some(
        (rt) => rt.type === 'text' && rt.text.link?.url === url
      )
  );
}

function firstParagraphLinkUrl(
  payload: ReturnType<typeof buildNotionBugReportPagePayload>
): string | undefined {
  const block = payload.children[0];
  if (block?.type !== 'paragraph') return undefined;
  const rich = block.paragraph.rich_text[0];
  return rich?.type === 'text' ? rich.text.link?.url : undefined;
}

describe('bugReports', () => {
  test('creates a replay-backed bug report and exposes replay data to clinic members', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const replayBody = JSON.stringify({
      title: 'Sidebar drag bug',
      events: [{ type: 2, timestamp: 1 }]
    });
    const storageId = storeReplay(replayBody);
    const created = await createBugReport(owner, clinicId, storageId, {
      replaySizeBytes: replayBody.length
    });

    expect(created.id).toBeTypeOf('string');
    expect(created.organizationId).toBe(clinicId);
    expect(created.reportedByName).toBe('Clinic Owner');
    expect(created.replayContentType).toBe('application/json');
    expect(created.replaySizeBytes).toBeGreaterThan(0);
    expect(created.metadata).toEqual(DEFAULT_METADATA);

    const stored = await getBugReport(t, created.id);
    expect(stored?.replayStorageId).toBe(storageId);
    expect(stored?.clinicId).toBe(clinicId);

    const replayUrl = await owner.authed.query(api.bugReports.getReplayUrl, {
      bugReportId: created.id
    });
    expect(replayUrl.url).toBeTypeOf('string');

    const bookmarks = await owner.authed.query(
      api.bugReports.listReplayBookmarks,
      { bugReportId: created.id }
    );
    expect(bookmarks).toEqual({ bookmarks: [] });
  });

  test('creates a text-only bug report without storage and exposes a null replay URL', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const created = await createTextOnlyBugReport(owner, clinicId);

    expect(created.replayContentType).toBeNull();
    expect(created.replaySizeBytes).toBeNull();
    expect(created.eventCount).toBe(0);

    const stored = await getBugReport(t, created.id);
    expect(stored?.replayStorageId).toBeUndefined();

    const replayUrl = await owner.authed.query(api.bugReports.getReplayUrl, {
      clinicId,
      bugReportId: created.id
    });
    expect(replayUrl.url).toBeNull();
  });

  test('Notion page body links to reported page when there is no session replay file', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const currentUrl = 'http://localhost:3000/patients/foo';
    const created = await createTextOnlyBugReport(owner, clinicId, {
      title: 'Text ticket',
      currentUrl
    });
    const payload = notionPayload(await getBugReport(t, created.id));
    const replayUrl = buildReplayPageUrl(TEST_NOTION_ENV.appUrl, created.id);

    expect(payload.properties['Replay URL']).toEqual({ url: replayUrl });
    expect(payload.children).toHaveLength(1);
    expect(payload.children[0]?.type).toBe('paragraph');
    expect(firstParagraphLinkUrl(payload)).toBe(currentUrl);
  });

  test('rejects anonymous and foreign-clinic replay reads', async () => {
    const t = makeTest();
    const alpha = await bootstrapClinic(t);
    const otherOwner = await bootstrapOtherClinic(t, {
      email: 'replay-other-owner@example.com',
      name: 'Replay Other Owner',
      clinicName: 'Replay Beta Clinic',
      slug: 'replay-beta-clinic'
    });
    const created = await createBugReport(
      alpha.owner,
      alpha.clinicId,
      storeReplay('{"events":[1]}')
    );

    await expectRejectedWithCode(
      () =>
        t.query(api.bugReports.getReplayUrl, { bugReportId: created.id }),
      ERROR_CODES.UNAUTHENTICATED
    );
    await expectRejectedWithCode(
      () =>
        otherOwner.owner.authed.query(api.bugReports.getReplayUrl, {
          bugReportId: created.id
        }),
      ERROR_CODES.BUG_REPORT_NOT_FOUND
    );
    await expectRejectedWithCode(
      () =>
        otherOwner.owner.authed.query(api.bugReports.listReplayBookmarks, {
          bugReportId: created.id
        }),
      ERROR_CODES.BUG_REPORT_NOT_FOUND
    );
  });

  test('rejects foreign bug report detail reads', async () => {
    const t = makeTest();
    const alpha = await bootstrapClinic(t);
    const beta = await bootstrapOtherClinic(t, {
      email: 'other-owner@example.com',
      name: 'Other Owner',
      clinicName: 'Beta Clinic',
      slug: 'beta-clinic'
    });
    const betaReport = await createBugReport(
      beta.owner,
      beta.clinicId,
      storeReplay('{"events":[2]}'),
      { title: 'Beta report' }
    );

    await expectRejectedWithCode(
      () =>
        alpha.owner.authed.query(api.bugReports.get, {
          clinicId: alpha.clinicId,
          bugReportId: betaReport.id
        }),
      ERROR_CODES.BUG_REPORT_NOT_FOUND
    );
  });

  test('creates bookmarks reactively and keeps them ordered by replay offset', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const created = await createBugReport(
      owner,
      clinicId,
      storeReplay('{"events":[1,2,3]}'),
      { durationMs: 20_000 }
    );

    await owner.authed.mutation(api.bugReports.createReplayBookmark, {
      clinicId,
      bugReportId: created.id,
      offsetMs: 15_000,
      title: 'Later moment'
    });
    const first = await owner.authed.mutation(
      api.bugReports.createReplayBookmark,
      {
        clinicId,
        bugReportId: created.id,
        offsetMs: 5_000,
        title: 'Earlier moment',
        description: 'The first visible glitch'
      }
    );

    expect(first.bookmark.title).toBe('Earlier moment');
    expect(first.bookmark.description).toBe('The first visible glitch');

    const bookmarks = await owner.authed.query(
      api.bugReports.listReplayBookmarks,
      { bugReportId: created.id }
    );
    expect(bookmarks.bookmarks.map((bookmark) => bookmark.offsetMs)).toEqual([
      5_000,
      15_000
    ]);
  });

  test('rejects bookmarks outside the replay duration', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const created = await createBugReport(
      owner,
      clinicId,
      storeReplay('{"events":[1]}'),
      { durationMs: 3_000 }
    );

    await expectRejectedWithCode(
      () =>
        owner.authed.mutation(api.bugReports.createReplayBookmark, {
          clinicId,
          bugReportId: created.id,
          offsetMs: 4_000,
          title: 'Out of range'
        }),
      ERROR_CODES.BUG_REPORT_BOOKMARK_OFFSET_INVALID
    );
  });

  test('rejects creating a bug report from an unsupported replay file type', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await expectRejectedWithCode(
      () =>
        owner.authed.mutation(api.bugReports.create, {
          clinicId,
          title: 'Invalid replay',
          currentUrl: 'http://localhost:3000/dashboard',
          userAgent: 'Mozilla/5.0',
          recordedAt: '2026-04-21T18:00:00.000Z',
          durationMs: 1_000,
          eventCount: 1,
          storageId: storeReplay('plain text replay', 'text/plain')
        }),
      ERROR_CODES.INVALID_FILE_TYPE
    );
  });

  test('initializes Notion sync as skipped when Notion credentials are incomplete', async () => {
    await withNotionEnv(
      {
        NAAB_PUBLIC_APP_URL: 'https://app.naab.test',
        NOTION_BUG_REPORTS_TOKEN: undefined,
        NOTION_BUG_REPORTS_DATABASE_ID: '78fc078e85cd821d82df816beb81d1d9'
      },
      async () => {
        const t = makeTest();
        const { owner, clinicId } = await bootstrapClinic(t);
        const created = await createBugReport(
          owner,
          clinicId,
          storeReplay('{"events":[1]}')
        );
        const stored = await getBugReport(t, created.id);
        expect(stored?.notionSyncStatus).toBe('skipped');
        expect(stored?.notionSyncAttempts).toBe(0);
      }
    );
  });

  test('initializes Notion sync as pending when Notion credentials are complete', async () => {
    await withNotionEnv(
      {
        NAAB_PUBLIC_APP_URL: 'https://app.naab.test',
        NOTION_BUG_REPORTS_TOKEN: 'test-token',
        NOTION_BUG_REPORTS_DATABASE_ID: '78fc078e85cd821d82df816beb81d1d9'
      },
      async () => {
        const t = makeTest();
        const { owner, clinicId } = await bootstrapClinic(t);
        const created = await createBugReport(
          owner,
          clinicId,
          storeReplay('{"events":[1]}')
        );
        const stored = await getBugReport(t, created.id);
        expect(stored?.notionSyncStatus).toBe('pending');
        expect(stored?.notionSyncAttempts).toBe(0);
        expect(stored?.notionPageUrl).toBeUndefined();
      }
    );
  });

  test('builds a Notion page payload with replay link and idempotency fields', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const created = await createBugReport(
      owner,
      clinicId,
      storeReplay('{"events":[1]}'),
      { description: 'Steps: open patients tab' }
    );
    const payload = notionPayload(await getBugReport(t, created.id));
    const replayUrl = buildReplayPageUrl(TEST_NOTION_ENV.appUrl, created.id);

    expect(payload.parent.database_id).toBe('notion-db');
    expect(payload.icon).toEqual(NOTION_BUG_REPORT_PAGE_ICON);
    expect(payload.properties['Replay URL']).toEqual({ url: replayUrl });
    expect(payload.properties['Environment']).toEqual({
      multi_select: [{ name: 'Test' }]
    });
    expect(payload.properties['Reporter Name']).toEqual({
      rich_text: [{ type: 'text', text: { content: 'Clinic Owner' } }]
    });
    expect(payload.properties['Convex Bug Report ID']).toBeUndefined();
    expect(payload.properties['Current URL']).toBeUndefined();
    expect(payload.properties['Reporter Email']).toBeUndefined();
    expect(payload.properties['QA Reviewer']).toBeUndefined();
    expect(hasParagraphLink(payload, replayUrl)).toBe(true);
    expect(payload.children.some((block) => block.type === 'divider')).toBe(
      true
    );
    expect(payload.children).toHaveLength(3);
    expect(payload.children.at(-1)?.type).toBe('paragraph');
  });

  test('Notion page body has no divider before replay link when there is no description', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const created = await createBugReport(owner, clinicId, storeReplay('{"events":[1]}'), {
      description: ''
    });
    const payload = notionPayload(await getBugReport(t, created.id));
    const replayUrl = buildReplayPageUrl(TEST_NOTION_ENV.appUrl, created.id);

    expect(payload.children.some((block) => block.type === 'divider')).toBe(
      false
    );
    expect(payload.children).toHaveLength(1);
    expect(hasParagraphLink(payload, replayUrl)).toBe(true);
  });

  test('maps the reporter Notion user to QA Reviewer when available', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const created = await createBugReport(
      owner,
      clinicId,
      storeReplay('{"events":[1]}')
    );
    const payload = notionPayload(
      await getBugReport(t, created.id),
      '1d6d872b-594c-81d0-a5b3-0002e1a3669f'
    );

    expect(payload.properties['Reporter Name']).toEqual({
      rich_text: [{ type: 'text', text: { content: 'Clinic Owner' } }]
    });
    expect(payload.properties['QA Reviewer']).toEqual({
      people: [{ id: '1d6d872b-594c-81d0-a5b3-0002e1a3669f' }]
    });
  });

  test('stores Notion sync success metadata', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const created = await createBugReport(
      owner,
      clinicId,
      storeReplay('{"events":[1]}')
    );

    await t.mutation(internal.internal.bugReports.markNotionSyncSuccess, {
      bugReportId: created.id,
      notionPageId: '344c078e-85cd-8009-abd3-eebf4451d5af',
      notionPageUrl: 'https://www.notion.so/344c078e85cd8009abd3eebf4451d5af'
    });

    const stored = await getBugReport(t, created.id);
    expect(stored?.notionSyncStatus).toBe('synced');
    expect(stored?.notionPageId).toBe('344c078e-85cd-8009-abd3-eebf4451d5af');
    expect(stored?.notionPageUrl).toBe(
      'https://www.notion.so/344c078e85cd8009abd3eebf4451d5af'
    );
    expect(stored?.notionSyncedAt).toBeTypeOf('number');
    expect(stored?.notionSyncError).toBeUndefined();
  });

  test('skips Notion sync when the token is missing without blocking the stored bug report', async () => {
    await withNotionEnv(
      {
        NAAB_PUBLIC_APP_URL: 'https://app.naab.test',
        NOTION_BUG_REPORTS_TOKEN: undefined,
        NOTION_BUG_REPORTS_DATABASE_ID: '78fc078e85cd821d82df816beb81d1d9'
      },
      async () => {
        const t = makeTest();
        const { owner, clinicId } = await bootstrapClinic(t);
        const created = await createBugReport(
          owner,
          clinicId,
          storeReplay('{"events":[1]}')
        );

        await owner.authed.action(
          api['internal/bugReports'].syncBugReportToNotion,
          { bugReportId: created.id }
        );

        const stored = await getBugReport(t, created.id);
        expect(stored?.title).toBe('Sidebar drag bug');
        expect(stored?.notionSyncStatus).toBe('skipped');
        expect(stored?.notionSyncAttempts).toBe(0);
        expect(stored?.notionSyncError).toBeUndefined();
      }
    );
  });
});
