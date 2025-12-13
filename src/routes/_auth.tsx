import { MoonIcon, TranslateIcon } from '@phosphor-icons/react';
import { Outlet, createFileRoute } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import useAuth from '@/hooks/_auth';

export const Route = createFileRoute('/_auth')({
  staticData: {
    isAuthRoute: true
  },
  component: RouteComponent
});

function RouteComponent() {
  const auth = useAuth();

  return (
    <main className="flex justify-center items-center min-h-dvh">
      <div className="absolute top-3 start-3 flex gap-x-2 z-10">
        <Button
          variant="ghost"
          size="equal"
          onClick={auth.toggleLanguage}
          prefixIcon={TranslateIcon}
          prefixIconProps={{
            weight: 'regular'
          }}
        />
        <Button
          variant="ghost"
          size="equal"
          onClick={auth.toggleTheme}
          prefixIcon={MoonIcon}
          prefixIconProps={{
            weight: 'regular'
          }}
        />
      </div>
      <div className="absolute inset-0 isolate overflow-hidden bg-background-base">
        <div className="absolute inset-y-0 left-1/2 w-[1200px] -translate-x-1/2 mask-intersect mask-[linear-gradient(black,transparent_320px),linear-gradient(90deg,transparent,black_5%,black_95%,transparent)]">
          <svg
            className="pointer-events-none absolute inset-0 text-neutral-200 dark:text-white/10 dark:opacity-70"
            width="100%"
            height="100%"
          >
            <defs>
              <pattern
                id="grid-_r_17_"
                x="-0.25"
                y="-1"
                width="60"
                height="60"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 60 0 L 0 0 0 60"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect fill="url(#grid-_r_17_)" width="100%" height="100%" />
          </svg>
        </div>
        <div className="absolute left-1/2 top-6 size-[80px] -translate-x-1/2 -translate-y-1/2 scale-x-[1.6] mix-blend-overlay">
          <div className="absolute -inset-16 mix-blend-overlay blur-[50px] saturate-[2] bg-[conic-gradient(from_90deg,#0EA5E9_5deg,#3B82F6_63deg,#06B6D4_115deg,#1D4ED8_170deg,#6366F1_220deg,#2563EB_286deg,#0EA5E9_360deg)]" />
          <div className="absolute -inset-16 mix-blend-overlay blur-[50px] saturate-[2] bg-[conic-gradient(from_90deg,#0EA5E9_5deg,#3B82F6_63deg,#06B6D4_115deg,#1D4ED8_170deg,#6366F1_220deg,#2563EB_286deg,#0EA5E9_360deg)]" />
        </div>
        <div className="absolute left-1/2 top-6 size-[80px] -translate-x-1/2 -translate-y-1/2 scale-x-[1.6] opacity-10">
          <div className="absolute -inset-16 mix-blend-overlay blur-[50px] saturate-[2] bg-[conic-gradient(from_90deg,#0EA5E9_5deg,#3B82F6_63deg,#06B6D4_115deg,#1D4ED8_170deg,#6366F1_220deg,#2563EB_286deg,#0EA5E9_360deg)]" />
        </div>
      </div>
      <Outlet />
    </main>
  );
}
