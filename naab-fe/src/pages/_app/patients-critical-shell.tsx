import { useMemo, useState } from 'react';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type {
  GetPatientsQueryParams,
  PatientListResponse
} from '@/lib/convex/data/patients/types';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';
import {
  combineSerializedBackendFilters,
  serializeFilterForBackend
} from '@/utils/common/filter-serializer';
import { decodeFiltersFromUrl } from '@/utils/common/filter-url';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  PATIENT_ACTIVITY_FILTER_VALUES,
  type PatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@/utils/common/patient-activity-filter';

interface PatientsCriticalShellProps {
  onRequestFullExperience: () => void;
}

function patientTabToParams(
  tab: PatientActivityFilter
): GetPatientsQueryParams {
  if (tab !== DEFAULT_PATIENT_ACTIVITY_FILTER) {
    return { activityFilter: tab, includeInactive: true };
  }

  return { includeInactive: true };
}

function getPatientTabLabel(t: TFunction, value: PatientActivityFilter) {
  if (value === 'recently_visited') {
    return t('patients.tabs.recentlyVisited');
  }
  if (value === 'idle') {
    return t('patients.tabs.idle');
  }
  if (value === 'no_visits') {
    return t('patients.tabs.noVisits');
  }

  return t('patients.tabs.all');
}

function serializedFilterFromUrl(filterParam?: string): string | undefined {
  if (!filterParam) {
    return undefined;
  }

  const root = decodeFiltersFromUrl(filterParam);

  return root ? serializeFilterForBackend(root) : undefined;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function getPatientsRows(data: PatientListResponse | undefined) {
  return data?.data?.slice(0, 10) ?? [];
}

export function PatientsCriticalShell(props: PatientsCriticalShellProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab = 'all', filters } = useSearch({ from: '/_app/patients' });
  const activeTab = tab as PatientActivityFilter;
  const [referenceTimestamp] = useState(getPatientActivityReferenceTimestampMs);
  const queryParams = useMemo<GetPatientsQueryParams>(() => {
    const params: GetPatientsQueryParams = {
      ...patientTabToParams(activeTab),
      referenceTimestamp
    };
    const filter = combineSerializedBackendFilters([
      serializedFilterFromUrl(filters)
    ]);

    return filter ? { ...params, filter } : params;
  }, [activeTab, filters, referenceTimestamp]);
  const patientsQuery = useQuery(patientQueries.list(queryParams));
  const rows = getPatientsRows(patientsQuery.data);
  const isEmpty = !patientsQuery.isLoading && rows.length === 0;

  const changeTab = (value: PatientActivityFilter) => {
    props.onRequestFullExperience();
    void navigate({
      to: '/patients',
      search: (previous) => ({
        ...previous,
        tab: value === DEFAULT_PATIENT_ACTIVITY_FILTER ? undefined : value
      })
    });
  };

  const openPatient = (patientId: string, isActive: boolean) => {
    if (!isActive) {
      props.onRequestFullExperience();

      return;
    }

    void navigate({
      to: '/patients/$patientId',
      params: { patientId }
    });
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden px-4 pb-4">
      <div className="shrink-0 border-b border-border-default">
        <div className="relative flex items-center gap-1 overflow-x-auto pt-2">
          {PATIENT_ACTIVITY_FILTER_VALUES.map((value) => {
            const isActiveTab = activeTab === value;
            const label = getPatientTabLabel(t, value);

            return (
              <button
                key={value}
                type="button"
                className={cn(
                  'relative h-10 shrink-0 px-3 text-sm font-medium transition-colors',
                  isActiveTab
                    ? 'text-secondary-foreground'
                    : 'text-text-secondary'
                )}
                onClick={() => changeTab(value)}
              >
                <TruncateText as="span" className="min-w-0 max-w-fit">
                  {label}
                </TruncateText>
                {isActiveTab ? (
                  <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <TruncateText
            as="h1"
            className="text-base font-semibold text-text-primary"
          >
            {t('commandPalette.items.patients')}
          </TruncateText>
          <TruncateText as="p" className="mt-0.5 text-sm text-text-tertiary">
            {patientsQuery.isLoading
              ? t('common.loading')
              : t('patients.labels.entries', { count: rows.length })}
          </TruncateText>
        </div>
        <button
          type="button"
          className="h-10 shrink-0 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
          onClick={props.onRequestFullExperience}
        >
          <TruncateText>{t('patients.action.addPatient')}</TruncateText>
        </button>
      </div>
      <div className="mt-3 min-h-0 flex-1 overflow-hidden rounded-md border border-border-default bg-background-base">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] border-b border-border-default bg-background-surface px-3 py-2 text-xs font-medium text-text-tertiary">
          <TruncateText as="span">{t('patients.columns.name')}</TruncateText>
          <TruncateText as="span">{t('patients.columns.phone')}</TruncateText>
        </div>
        <div className="divide-y divide-border-default">
          {rows.map((patient) => (
            <button
              key={patient.id}
              type="button"
              className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 text-start"
              onClick={() => openPatient(patient.id, patient.isActive)}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
                  {getInitials(patient.fullName) || '?'}
                </span>
                <span className="min-w-0">
                  <TruncateText
                    as="span"
                    className="text-sm font-medium text-text-primary"
                  >
                    {patient.fullName}
                  </TruncateText>
                  <TruncateText
                    as="span"
                    className="text-xs text-text-tertiary"
                  >
                    {patient.family?.name ?? '-'}
                  </TruncateText>
                </span>
              </span>
              <TruncateText
                as="span"
                className="max-w-32 text-sm text-text-primary"
                dir="ltr"
              >
                {patient.phone?.trim() || '-'}
              </TruncateText>
            </button>
          ))}
          {patientsQuery.isLoading
            ? Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="size-8 shrink-0 rounded-full bg-background-elevated" />
                    <div className="min-w-0 flex-1">
                      <div className="h-3.5 w-32 max-w-full rounded bg-background-elevated" />
                      <div className="mt-1.5 h-3 w-20 rounded bg-background-elevated" />
                    </div>
                  </div>
                  <div className="h-3.5 w-20 rounded bg-background-elevated" />
                </div>
              ))
            : null}
          {isEmpty ? (
            <div className="px-3 py-8 text-center text-sm text-text-tertiary">
              <TruncateText>{t('patients.labels.emptyMessage')}</TruncateText>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
