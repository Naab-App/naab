import { useTranslation } from 'react-i18next';

import { TabAppointmentHistory } from './tab-appointment-history';
import { TabPatientInformation } from './tab-patient-information';
import { TabTreatmentPlans } from './tab-treatment-plans';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import type {
  PatientDetailHook,
  PatientDetailTab
} from '@/hooks/pages/_app/patient-detail';

interface PatientTabsProps {
  patientDetail: PatientDetailHook;
}

interface PatientTabsComponentProps {
  props: PatientTabsProps;
}

export function PatientTabs(props: PatientTabsComponentProps) {
  const tabsProps = props.props;
  const { t } = useTranslation();

  const tabs: Tab[] = [
    {
      label: t('patientDetail.tabs.patientInformation'),
      value: 'patient-information'
    },
    {
      label: t('patientDetail.tabs.treatmentPlans'),
      value: 'treatment-plans'
    },
    {
      label: t('patientDetail.tabs.appointmentHistory'),
      value: 'appointment-history'
    }
  ];

  const handleTabChange = (value: string) => {
    tabsProps.patientDetail.setActiveTab(value as PatientDetailTab);
  };

  const commonTabsProps = {
    tabs,
    activeTab: tabsProps.patientDetail.activeTab,
    onTabChange: handleTabChange,
    showAllTab: false
  };

  const renderTabContent = () => {
    switch (tabsProps.patientDetail.activeTab) {
      case 'patient-information':
        return (
          <TabPatientInformation patientDetail={tabsProps.patientDetail} />
        );
      case 'treatment-plans':
        return (
          <TabTreatmentPlans props={{ patientDetail: tabsProps.patientDetail }} />
        );
      case 'appointment-history':
        return (
          <TabAppointmentHistory
            props={{ patientDetail: tabsProps.patientDetail }}
          />
        );
      default:
        return (
          <TabPatientInformation patientDetail={tabsProps.patientDetail} />
        );
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Tabs props={commonTabsProps} />
      <div className="flex-1 min-h-0 overflow-hidden">{renderTabContent()}</div>
    </div>
  );
}
