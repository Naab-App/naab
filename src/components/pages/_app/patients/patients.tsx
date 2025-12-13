import { PrimaryColumn } from './primary-column';
import { SectionColumn } from './section-column';
import { type PatientsHook } from '@/hooks/pages/_app/patients/patients';

interface PatientsProps {
  patients: PatientsHook;
}

interface PatientsComponentProps {
  props: PatientsProps;
}

export function Patients(props: PatientsComponentProps) {
  const patientsProps = props.props;
  const primaryProps = { patients: patientsProps.patients };
  const sectionProps = { patients: patientsProps.patients };
  return (
    <div className="flex gap-6 p-6 w-full">
      <div className="flex-1 flex flex-col gap-y-4">
        <PrimaryColumn props={primaryProps} />
      </div>
      <div className="flex-[1.6] flex flex-col gap-y-4">
        <SectionColumn props={sectionProps} />
      </div>
    </div>
  );
}

