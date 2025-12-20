import { AddressSection } from './address-section';
import { ContactSection } from './contact-section';
import { PersonalSection } from './personal-section';
import { SystemSection } from './system-section';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabPatientInformation } from '@/hooks/pages/_app/patient-detail/tab-patient-information';

interface TabPatientInformationProps {
  patientDetail: PatientDetailHook;
}

export function TabPatientInformation(props: TabPatientInformationProps) {
  const tabPatientInformation = useTabPatientInformation({
    patientDetail: props.patientDetail
  });
  const sections = tabPatientInformation.sections;

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PersonalSection props={{ section: sections.personal }} />
        <AddressSection props={{ section: sections.address }} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ContactSection props={{ section: sections.contact }} />
        <SystemSection props={{ section: sections.system }} />
      </div>
    </div>
  );
}
