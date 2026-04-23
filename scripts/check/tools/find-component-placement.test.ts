import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { analyzeComponentPlacement } from './find-component-placement';

const tempDirs: string[] = [];

afterEach(() => {
  const dirPath = tempDirs.pop();

  if (dirPath) {
    rmSync(dirPath, { recursive: true, force: true });
  }
});

describe('analyzeComponentPlacement', () => {
  test('keeps single-route pages components valid', () => {
    const repoRoot = createFixture({
      'src/routes/__root.tsx': `
        import { createRootRoute } from '@tanstack/react-router';

        export const Route = createRootRoute({});
      `,
      'src/routes/_app.tsx': `
        import { createFileRoute, Outlet } from '@tanstack/react-router';

        export const Route = createFileRoute('/_app')({
          component: () => <Outlet />
        });
      `,
      'src/routes/_app/dashboard.tsx': `
        import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

        export const Route = createFileRoute('/_app/dashboard')({
          component: lazyRouteComponent(() => import('@/pages/_app/dashboard'), 'DashboardPage')
        });
      `,
      'src/pages/_app/dashboard.tsx': `
        import { UniquePageThing } from '@/components/pages/_app/dashboard/unique-page-thing';

        export function DashboardPage() {
          return <UniquePageThing />;
        }
      `,
      'src/components/pages/_app/dashboard/unique-page-thing.tsx': `
        export function UniquePageThing() {
          return <div>unique</div>;
        }
      `
    });

    const report = analyzeComponentPlacement({ repoRoot });

    expect(
      findComponent(
        report,
        'src/components/pages/_app/dashboard/unique-page-thing.tsx'
      )?.routePaths
    ).toEqual(['/_app/dashboard']);
    expect(report.violations).toHaveLength(0);
  });

  test('reports pages components reused by multiple routes', () => {
    const repoRoot = createFixture({
      'src/routes/__root.tsx': `
        import { createRootRoute } from '@tanstack/react-router';

        export const Route = createRootRoute({});
      `,
      'src/routes/waitlist.tsx': `
        import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

        export const Route = createFileRoute('/waitlist')({
          component: lazyRouteComponent(() => import('@/pages/waitlist/waitlist-page'), 'WaitlistPage')
        });
      `,
      'src/routes/promo.tsx': `
        import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

        export const Route = createFileRoute('/promo')({
          component: lazyRouteComponent(() => import('@/pages/waitlist/waitlist-page'), 'WaitlistPage')
        });
      `,
      'src/pages/waitlist/waitlist-page.tsx': `
        import { WaitlistHero } from '@/components/pages/waitlist/waitlist-hero';

        export function WaitlistPage() {
          return <WaitlistHero />;
        }
      `,
      'src/components/pages/waitlist/waitlist-hero.tsx': `
        export function WaitlistHero() {
          return <section>hero</section>;
        }
      `
    });

    const report = analyzeComponentPlacement({ repoRoot });
    const violation = report.violations.find(
      (item) =>
        item.rule === 'pages-used-multi-route' &&
        item.file === 'src/components/pages/waitlist/waitlist-hero.tsx'
    );

    expect(violation?.routePaths).toEqual(['/promo', '/waitlist']);
  });

  test('reports common components that are only used by one route', () => {
    const repoRoot = createFixture({
      'src/routes/__root.tsx': `
        import { createRootRoute } from '@tanstack/react-router';

        export const Route = createRootRoute({});
      `,
      'src/routes/waitlist.tsx': `
        import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

        export const Route = createFileRoute('/waitlist')({
          component: lazyRouteComponent(() => import('@/pages/waitlist/waitlist-page'), 'WaitlistPage')
        });
      `,
      'src/pages/waitlist/waitlist-page.tsx': `
        import { LonelyBadge } from '@/components/common/lonely-badge';

        export function WaitlistPage() {
          return <LonelyBadge />;
        }
      `,
      'src/components/common/lonely-badge.tsx': `
        export function LonelyBadge() {
          return <span>badge</span>;
        }
      `
    });

    const report = analyzeComponentPlacement({ repoRoot });
    const violation = report.violations.find(
      (item) =>
        item.rule === 'common-used-single-route' &&
        item.file === 'src/components/common/lonely-badge.tsx'
    );

    expect(violation?.routePaths).toEqual(['/waitlist']);
  });

  test('inherits ancestor layout usage for descendant routes', () => {
    const repoRoot = createFixture({
      'src/routes/__root.tsx': `
        import { createRootRoute } from '@tanstack/react-router';

        export const Route = createRootRoute({});
      `,
      'src/routes/_auth.tsx': `
        import { createFileRoute, Outlet } from '@tanstack/react-router';
        import { AuthShell } from '@/components/pages/_auth/auth-shell';

        export const Route = createFileRoute('/_auth')({
          component: () => (
            <AuthShell>
              <Outlet />
            </AuthShell>
          )
        });
      `,
      'src/routes/_auth/sign-in.tsx': `
        import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

        export const Route = createFileRoute('/_auth/sign-in')({
          component: lazyRouteComponent(() => import('@/pages/_auth/sign-in'), 'SignInPage')
        });
      `,
      'src/routes/_auth/sign-up.tsx': `
        import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

        export const Route = createFileRoute('/_auth/sign-up')({
          component: lazyRouteComponent(() => import('@/pages/_auth/sign-up'), 'SignUpPage')
        });
      `,
      'src/pages/_auth/sign-in.tsx': `
        export function SignInPage() {
          return <div>sign in</div>;
        }
      `,
      'src/pages/_auth/sign-up.tsx': `
        export function SignUpPage() {
          return <div>sign up</div>;
        }
      `,
      'src/components/pages/_auth/auth-shell.tsx': `
        export function AuthShell(props: { children: React.ReactNode }) {
          return <div>{props.children}</div>;
        }
      `
    });

    const report = analyzeComponentPlacement({ repoRoot });
    const violation = report.violations.find(
      (item) =>
        item.rule === 'pages-used-multi-route' &&
        item.file === 'src/components/pages/_auth/auth-shell.tsx'
    );

    expect(violation?.routePaths).toEqual(['/_auth/sign-in', '/_auth/sign-up']);
  });

  test('ignores routeTree.gen.ts dependency edges', () => {
    const repoRoot = createFixture({
      'src/routes/__root.tsx': `
        import { createRootRoute } from '@tanstack/react-router';

        export const Route = createRootRoute({});
      `,
      'src/routes/one.tsx': `
        import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

        export const Route = createFileRoute('/one')({
          component: lazyRouteComponent(() => import('@/pages/one'), 'OnePage')
        });
      `,
      'src/routes/two.tsx': `
        import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

        export const Route = createFileRoute('/two')({
          component: lazyRouteComponent(() => import('@/pages/two'), 'TwoPage')
        });
      `,
      'src/pages/one.tsx': `
        import '@/lib/uses-route-tree';

        export function OnePage() {
          return <div>one</div>;
        }
      `,
      'src/pages/two.tsx': `
        import { TwoOnly } from '@/components/pages/two/two-only';

        export function TwoPage() {
          return <TwoOnly />;
        }
      `,
      'src/lib/uses-route-tree.ts': `
        import '@/routeTree.gen';
      `,
      'src/routeTree.gen.ts': `
        import '@/routes/one';
        import '@/routes/two';
      `,
      'src/components/pages/two/two-only.tsx': `
        export function TwoOnly() {
          return <div>two</div>;
        }
      `
    });

    const report = analyzeComponentPlacement({ repoRoot });
    const component = findComponent(
      report,
      'src/components/pages/two/two-only.tsx'
    );

    expect(component?.routePaths).toEqual(['/two']);
    expect(
      report.violations.find(
        (item) => item.file === 'src/components/pages/two/two-only.tsx'
      )
    ).toBeUndefined();
  });
});

function createFixture(files: Record<string, string>): string {
  const repoRoot = mkdtempSync(join(tmpdir(), 'component-placement-'));
  tempDirs.push(repoRoot);

  for (const [relativePath, content] of Object.entries(files)) {
    const filePath = join(repoRoot, relativePath);
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, normalizeFixture(content));
  }

  return repoRoot;
}

function normalizeFixture(content: string): string {
  return `${content.trim()}\n`;
}

function findComponent(
  report: ReturnType<typeof analyzeComponentPlacement>,
  file: string
) {
  return report.components.find((component) => component.file === file);
}
