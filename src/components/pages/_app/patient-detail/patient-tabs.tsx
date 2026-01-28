import { useTranslation } from 'react-i18next';

import { TabAppointmentHistory } from './tab-appointment-history';
import { TabInvoices } from './tab-invoices';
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

export function PatientTabs(props: PatientTabsProps) {
  const { t } = useTranslation();
  const tabs: Tab[] = [
    {
      label: t('patientDetail.tabs.patientInformation'),
      value: 'patient-information'
    },
    { label: t('patientDetail.tabs.treatmentPlans'), value: 'treatment-plans' },
    { label: t('patientDetail.tabs.invoices'), value: 'invoices' },
    {
      label: t('patientDetail.tabs.appointmentHistory'),
      value: 'appointment-history'
    }
  ];
  const handleTabChange = (value: string) => {
    props.patientDetail.setActiveTab(value as PatientDetailTab);
  };
  const renderTabContent = () => {
    switch (props.patientDetail.activeTab) {
      case 'patient-information':
        return <TabPatientInformation patientDetail={props.patientDetail} />;
      case 'treatment-plans':
        return <TabTreatmentPlans patientDetail={props.patientDetail} />;
      case 'appointment-history':
        return <TabAppointmentHistory patientDetail={props.patientDetail} />;
      case 'invoices':
        return <TabInvoices patientDetail={props.patientDetail} />;
      default:
        return <TabPatientInformation patientDetail={props.patientDetail} />;
    }
  };
  return (
    <div className="flex flex-col h-full overflow-hidden px-4 pb-4">
      <Tabs
        tabs={tabs}
        activeTab={props.patientDetail.activeTab}
        onTabChange={handleTabChange}
        showAllTab={false}
      />
      <div className="flex-1 min-h-0 overflow-hidden">{renderTabContent()}</div>
    </div>
  );
}
