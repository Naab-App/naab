import { getRouteApi } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
import { PatientHeaderSkeleton } from '@/components/pages/_app/patient-detail/patient-detail-skeletons';
import { PatientHeader } from '@/components/pages/_app/patient-detail/patient-header/patient-header';
import { PatientTabs } from '@/components/pages/_app/patient-detail/patient-tabs';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import { usePatientDetail } from '@/hooks/pages/_app/patient-detail';

const routeApi = getRouteApi('/_app/patients_/$patientId');

export function PatientDetailPage() {
  const loaderData = routeApi.useLoaderData();
  const patientDetail = usePatientDetail(loaderData);
  const showInitialSkeleton = useInitialSkeleton({
    enabled: loaderData.showInitialSkeleton
  });
  const isPatientInformationTab =
    patientDetail.activeTab === 'patient-information';

  return (
    <div className="flex flex-col h-full w-full">
      <AnimatePresence initial={false}>
        {isPatientInformationTab && (
          <motion.div
            key="patient-header"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: 'hidden' }}
          >
            {showInitialSkeleton ? (
              <PatientHeaderSkeleton />
            ) : (
              <PatientHeader patientDetail={patientDetail} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex-1 min-h-0">
        <PatientTabs
          patientDetail={patientDetail}
          showInitialSkeleton={showInitialSkeleton}
        />
      </div>
    </div>
  );
}
