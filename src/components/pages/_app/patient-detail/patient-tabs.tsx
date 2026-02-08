import { useTranslation } from 'react-i18next';

import { TabAppointmentHistory } from './tab-appointment-history';
import { TabInvoices } from './tab-invoices';
import { TabPatientInformation } from './tab-patient-information';
import { TabTeethDiagram } from './tab-teeth-diagram';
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
  const isTeethDiagram = props.patientDetail.activeTab === 'teeth-diagram';
  const tabs: Tab[] = [
    {
      label: t('patientDetail.tabs.patientInformation'),
      value: 'patient-information'
    },
    { label: t('patientDetail.tabs.invoices'), value: 'invoices' },
    {
      label: t('patientDetail.tabs.appointmentHistory'),
      value: 'appointment-history'
    },
    {
      label: t('patientDetail.tabs.teethDiagram', 'Teeth Diagram'),
      value: 'teeth-diagram'
    }
  ];
  const handleTabChange = (value: string) => {
    props.patientDetail.setActiveTab(value as PatientDetailTab);
  };
  const renderTabContent = () => {
    switch (props.patientDetail.activeTab) {
      case 'patient-information':
        return <TabPatientInformation patientDetail={props.patientDetail} />;
      case 'teeth-diagram':
        return <TabTeethDiagram patientDetail={props.patientDetail} />;
      case 'appointment-history':
        return <TabAppointmentHistory patientDetail={props.patientDetail} />;
      case 'invoices':
        return <TabInvoices patientDetail={props.patientDetail} />;
      default:
        return <TabPatientInformation patientDetail={props.patientDetail} />;
    }
  };
  return (
    <div className={isTeethDiagram ? 'flex flex-col h-full overflow-hidden' : 'flex flex-col h-full overflow-hidden px-4 pb-4'}>
      <Tabs
        tabs={tabs}
        activeTab={props.patientDetail.activeTab}
        onTabChange={handleTabChange}
        showAllTab={false}
        noNegativeMargin={isTeethDiagram}
      />
      <div className="flex-1 min-h-0">{renderTabContent()}</div>
    </div>
  );
}
