import { useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { performConvexAuthLogout } from '@/lib/convex/auth-session';
import { useRouter } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { AuthPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth';

function getSetupSummary(input: {
  clinicsCount: number;
  activeClinicName: string | null;
}) {
  if (input.clinicsCount === 0) {
    return 'Create your first clinic to finish setting up Convex onboarding.';
  }

  if (!input.activeClinicName) {
    return 'Choose which clinic should stay active for this Convex-backed account.';
  }

  return `Active clinic: ${input.activeClinicName}. The main app still stays on the setup surface for this migration phase.`;
}

export function SetupStatusPage() {
  const router = useRouter();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const [isReloading, setIsReloading] = useState(false);
  const currentUser = useQuery(convexApi.users.getCurrentUser, {});
  const clinics = useQuery(convexApi.clinics.listForSelection, {});
  const activeClinic = useQuery(convexApi.clinics.getActive, {});

  const identityLabel =
    currentUser?.email || currentUser?.name || 'your account';
  const clinicsCount = clinics?.length ?? 0;
  const isRefreshing =
    isReloading ||
    currentUser === undefined ||
    clinics === undefined ||
    activeClinic === undefined;
  const summary = getSetupSummary({
    clinicsCount,
    activeClinicName: activeClinic?.name ?? null
  });

  return (
    <AuthPageWrapper>
      <AuthPageHeader
        title="Clinic setup"
        subtitle={`Signed in as ${identityLabel}.`}
        variant="stacked"
      />
      <div className="rounded-lg border border-border-default bg-background-base px-4 py-4 text-sm leading-6 text-text-secondary">
        <p>{summary}</p>
        {activeClinic && (
          <p className="mt-3 text-text-primary">
            {activeClinic.role
              ? `${activeClinic.name} (${activeClinic.role})`
              : activeClinic.name}
          </p>
        )}
        {!activeClinic && clinicsCount > 0 && (
          <p className="mt-3 text-text-primary">
            {clinicsCount} clinic{clinicsCount === 1 ? '' : 's'} available.
          </p>
        )}
      </div>
      <div className="flex flex-col gap-y-3">
        {clinicsCount === 0 ? (
          <Button
            variant="primary"
            size="lgp"
            weight="medium"
            layout="full"
            onClick={() => {
              void router.navigate({ to: '/create-clinic' });
            }}
          >
            Create clinic
          </Button>
        ) : (
          <Button
            variant="primary"
            size="lgp"
            weight="medium"
            layout="full"
            onClick={() => {
              void router.navigate({ to: '/select-clinic' });
            }}
          >
            {activeClinic ? 'Switch clinic' : 'Select clinic'}
          </Button>
        )}
        {clinicsCount > 0 && !activeClinic && (
          <Button
            variant="outline"
            size="lgp"
            weight="medium"
            layout="full"
            onClick={() => {
              void router.navigate({ to: '/create-clinic' });
            }}
          >
            Create another clinic
          </Button>
        )}
        <Button
          variant="outline"
          size="lgp"
          weight="medium"
          layout="full"
          onClick={() => {
            setIsReloading(true);
            window.location.reload();
          }}
          loading={isRefreshing}
        >
          Refresh status
        </Button>
        <Button
          variant="outline"
          size="lgp"
          weight="medium"
          layout="full"
          onClick={() => {
            void performConvexAuthLogout();
          }}
          loading={isLoggingOut}
        >
          Sign out
        </Button>
      </div>
    </AuthPageWrapper>
  );
}
