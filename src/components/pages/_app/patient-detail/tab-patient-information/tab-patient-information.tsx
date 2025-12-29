import {
  ClockIcon,
  MapPinIcon,
  PhoneIcon,
  UserCircleIcon
} from '@phosphor-icons/react';

import { InformationSection } from './information-section';
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger
} from '@/components/ui/accordion';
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
    <div className="p-6">
      <Accordion
        defaultValue={['personal', 'contact', 'address', 'system']}
        multiple
      >
        <AccordionItem value="personal">
          <AccordionTrigger>
            <InformationSection
              props={{
                icon: (
                  <UserCircleIcon
                    weight="duotone"
                    className="size-5 text-primary"
                  />
                ),
                title: sections.personal.title
              }}
            />
          </AccordionTrigger>
          <AccordionPanel className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
            {sections.personal.items.map((item) => (
              <div key={item.label} className="flex flex-col gap-1">
                <span className="text-xs font-medium text-text-secondary">
                  {item.label}
                </span>
                <span
                  className={`text-sm ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
                >
                  {item.value}
                </span>
              </div>
            ))}
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="contact">
          <AccordionTrigger>
            <InformationSection
              props={{
                icon: (
                  <PhoneIcon weight="duotone" className="size-5 text-primary" />
                ),
                title: sections.contact.title
              }}
            />
          </AccordionTrigger>
          <AccordionPanel className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
            {sections.contact.items.map((item) => (
              <div key={item.label} className="flex flex-col gap-1">
                <span className="text-xs font-medium text-text-secondary">
                  {item.label}
                </span>
                {item.href ? (
                  <a
                    href={item.href}
                    target={
                      item.href.startsWith('http://') ||
                      item.href.startsWith('https://')
                        ? '_blank'
                        : undefined
                    }
                    rel={
                      item.href.startsWith('http://') ||
                      item.href.startsWith('https://')
                        ? 'noreferrer'
                        : undefined
                    }
                    className="text-sm text-primary hover:underline"
                  >
                    {item.value}
                  </a>
                ) : (
                  <span
                    className={`text-sm ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
                  >
                    {item.value}
                  </span>
                )}
              </div>
            ))}
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="address">
          <AccordionTrigger>
            <InformationSection
              props={{
                icon: (
                  <MapPinIcon
                    weight="duotone"
                    className="size-5 text-primary"
                  />
                ),
                title: sections.address.title
              }}
            />
          </AccordionTrigger>
          <AccordionPanel className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-4">
            {sections.address.items.map((item) => (
              <div key={item.label} className="flex flex-col gap-1">
                <span className="text-xs font-medium text-text-secondary">
                  {item.label}
                </span>
                <span
                  className={`text-sm ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
                >
                  {item.value}
                </span>
              </div>
            ))}
          </AccordionPanel>
        </AccordionItem>
        <AccordionItem value="system">
          <AccordionTrigger>
            <InformationSection
              props={{
                icon: (
                  <ClockIcon weight="duotone" className="size-5 text-primary" />
                ),
                title: sections.system.title
              }}
            />
          </AccordionTrigger>
          <AccordionPanel className="grid grid-cols-2 gap-x-6 gap-y-4">
            {sections.system.items.map((item) => (
              <div key={item.label} className="flex flex-col gap-1">
                <span className="text-xs font-medium text-text-secondary">
                  {item.label}
                </span>
                <span
                  className={`text-sm font-mono ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
                >
                  {item.value}
                </span>
              </div>
            ))}
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
