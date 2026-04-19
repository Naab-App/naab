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
