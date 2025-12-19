import type { ReactNode } from 'react';

import {
  GearIcon,
  MapPinIcon,
  NoteIcon,
  PhoneIcon,
  UserCircleIcon
} from '@phosphor-icons/react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import {
  type TabPatientInformationItem,
  useTabPatientInformation
} from '@/hooks/pages/_app/patient-detail/tab-patient-information';

interface TabPatientInformationProps {
  patientDetail: PatientDetailHook;
}

interface TabPatientInformationComponentProps {
  props: TabPatientInformationProps;
}

interface PatientInformationItemProps {
  item: TabPatientInformationItem;
}

interface PatientInformationItemComponentProps {
  props: PatientInformationItemProps;
}

function PatientInformationItem(props: PatientInformationItemComponentProps) {
  const itemProps = props.props;
  const item = itemProps.item;
  const isExternalHref =
    item.href?.startsWith('http://') || item.href?.startsWith('https://');

  const valueClassName = item.isMonospace
    ? 'font-mono text-xs break-all'
    : 'text-sm break-words';

  const valueColorClassName = item.isPlaceholder
    ? 'text-text-tertiary'
    : 'text-text-primary';

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-text-tertiary">{item.label}</span>
      {item.badgeVariant ? (
        <Badge variant={item.badgeVariant}>{item.value}</Badge>
      ) : item.href ? (
        <a
          href={item.href}
          target={isExternalHref ? '_blank' : undefined}
          rel={isExternalHref ? 'noreferrer' : undefined}
          className={`text-sm text-primary hover:underline break-all`}
        >
          {item.value}
        </a>
      ) : (
        <span className={`${valueClassName} ${valueColorClassName}`}>
          {item.value}
        </span>
      )}
    </div>
  );
}

interface PatientInformationCardIconProps {
  icon: ReactNode;
}

interface PatientInformationCardIconComponentProps {
  props: PatientInformationCardIconProps;
}

function PatientInformationCardIcon(props: PatientInformationCardIconComponentProps) {
  const iconProps = props.props;
  return (
    <div className="size-9 rounded-xl bg-primary/10 flex items-center justify-center">
      {iconProps.icon}
    </div>
  );
}

export function TabPatientInformation(props: TabPatientInformationComponentProps) {
  const tabProps = props.props;
  const tabPatientInformation = useTabPatientInformation({
    patientDetail: tabProps.patientDetail
  });

  if (!tabPatientInformation.patient) {
    return null;
  }

  const personalSection = tabPatientInformation.sections.personal;
  const contactSection = tabPatientInformation.sections.contact;
  const addressSection = tabPatientInformation.sections.address;
  const systemSection = tabPatientInformation.sections.system;
  const notesSection = tabPatientInformation.sections.notes;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PatientInformationCardIcon
                props={{
                  icon: (
                  <UserCircleIcon
                    weight="duotone"
                    className="size-5 text-primary"
                  />
                  )
                }}
              />
              <CardTitle className="text-base">{personalSection.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {personalSection.items.map((item) => (
              <PatientInformationItem key={item.label} props={{ item }} />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PatientInformationCardIcon
                props={{
                  icon: (
                  <PhoneIcon
                    weight="duotone"
                    className="size-5 text-primary"
                  />
                  )
                }}
              />
              <CardTitle className="text-base">{contactSection.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {contactSection.items.map((item) => (
              <PatientInformationItem key={item.label} props={{ item }} />
            ))}
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PatientInformationCardIcon
                props={{
                  icon: (
                  <MapPinIcon
                    weight="duotone"
                    className="size-5 text-primary"
                  />
                  )
                }}
              />
              <CardTitle className="text-base">{addressSection.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addressSection.items.map((item) => (
              <PatientInformationItem key={item.label} props={{ item }} />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PatientInformationCardIcon
                props={{
                  icon: (
                  <GearIcon
                    weight="duotone"
                    className="size-5 text-primary"
                  />
                  )
                }}
              />
              <CardTitle className="text-base">{systemSection.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {systemSection.items.map((item) => (
              <PatientInformationItem key={item.label} props={{ item }} />
            ))}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PatientInformationCardIcon
              props={{
                icon: (
                <NoteIcon
                  weight="duotone"
                  className="size-5 text-primary"
                />
                )
              }}
            />
            <CardTitle className="text-base">{notesSection.title}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-text-secondary whitespace-pre-wrap break-words">
            {notesSection.value}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
