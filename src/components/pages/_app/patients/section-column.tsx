import { AppointmentsSection } from './sections/appointments-section';
import { BillingSection } from './sections/billing-section';
import { ClinicalNotesSection } from './sections/clinical-notes-section';
import { OverviewSection } from './sections/overview-section';
import { TreatmentPlansSection } from './sections/treatment-plans-section';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { type PatientsHook } from '@/hooks/pages/_app/patients/patients';
import { cn } from '@/utils/common';

interface SectionColumnProps {
  patients: PatientsHook;
}

interface SectionColumnComponentProps {
  props: SectionColumnProps;
}

export function SectionColumn(props: SectionColumnComponentProps) {
  const patients = props.props.patients;
  const overviewProps = { patients };
  const appointmentsProps = { patients };
  const plansProps = { patients };
  const billingProps = { patients };
  const notesProps = { patients };
  return (
    <Card className="p-4 gap-y-4 w-full">
      <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
        {patients.sections.map((section) => (
          <Button
            key={section.key}
            variant={patients.activeSection === section.key ? 'primary' : 'outline'}
            size="lg"
            className={cn(
              'h-10 rounded-full px-4 text-sm font-medium whitespace-nowrap',
              patients.activeSection === section.key
                ? 'bg-primary text-text-inverted'
                : 'bg-background-base text-text-primary'
            )}
            onClick={() => patients.setActiveSection(section.key)}
          >
            <span>{section.label}</span>
            {section.badge && (
              <span className="ms-2 rounded-full bg-background-muted px-2 py-0.5 text-xs text-text-secondary">
                {section.badge}
              </span>
            )}
          </Button>
        ))}
      </div>
      {patients.activeSection === 'overview' && <OverviewSection props={overviewProps} />}
      {patients.activeSection === 'appointments' && (
        <AppointmentsSection props={appointmentsProps} />
      )}
      {patients.activeSection === 'treatmentPlans' && (
        <TreatmentPlansSection props={plansProps} />
      )}
      {patients.activeSection === 'billing' && <BillingSection props={billingProps} />}
      {patients.activeSection === 'notes' && <ClinicalNotesSection props={notesProps} />}
    </Card>
  );
}

