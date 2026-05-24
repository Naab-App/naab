import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { type Tab } from '@/components/common/custom-tabs';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import { canAccessPatientDetailTab } from '@/hooks/pages/_app/patient-detail/patient-detail-permissions';
import {
  isPatientDetailTab,
  type PatientTabsParams
} from '@/hooks/pages/_app/patient-detail/patient-tabs-props-equal';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export type { PatientTabsParams } from '@/hooks/pages/_app/patient-detail/patient-tabs-props-equal';

const PATIENT_DETAIL_TAB_DEFINITIONS: ReadonlyArray<{
  labelKey: `patientDetail.tabs.${string}`;
  value: PatientDetailTab;
}> = [
  {
    labelKey: 'patientDetail.tabs.patientInformation',
    value: 'patient-information'
  },
  { labelKey: 'patientDetail.tabs.invoices', value: 'invoices' },
  { labelKey: 'patientDetail.tabs.visitHistory', value: 'visit-history' },
  { labelKey: 'patientDetail.tabs.teethDiagram', value: 'teeth-diagram' },
  { labelKey: 'patientDetail.tabs.prescriptions', value: 'prescriptions' }
];

export function usePatientTabs(params: PatientTabsParams) {
  const { t } = useTranslation();
  const useVisits = useUserPreferencesStore(
    (state) => state.appearance.useVisits
  );
  const activeTab = params.patientDetail.activeTab;
  const isTeethDiagram = activeTab === 'teeth-diagram';
  const tabAccessRights = params.patientDetail.tabAccessRights;
  const canShowClinicalPanels = useVisits && tabAccessRights.canViewClinical;

  const tabs: Tab[] = useMemo(() => {
    const accessibleTabs = PATIENT_DETAIL_TAB_DEFINITIONS.filter((tab) =>
      canAccessPatientDetailTab(tab.value, tabAccessRights)
    ).map((tab) => ({
      label: t(tab.labelKey),
      value: tab.value
    }));

    if (useVisits) {
      return accessibleTabs;
    }

    return accessibleTabs.filter((tab) => tab.value !== 'visit-history');
  }, [tabAccessRights, t, useVisits]);

  const shouldShowTabSelector =
    tabs.length !== 1 || tabs[0]?.value !== 'patient-information';

  const setActiveTab = params.patientDetail.setActiveTab;

  const handleTabChange = useCallback(
    (value: string) => {
      if (!isPatientDetailTab(value)) {
        return;
      }

      setActiveTab(value);
    },
    [setActiveTab]
  );

  return {
    activeTab,
    canShowClinicalPanels,
    handleTabChange,
    isTeethDiagram,
    shouldShowTabSelector,
    tabs
  };
}
