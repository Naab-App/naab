import { getRouteApi } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'framer-motion';

import { PageLayout } from '@/components/common/page-layout';
import {
  PatientHeader,
  PatientTabs
} from '@/components/pages/_app/patient-detail';
import { usePatientDetail } from '@/hooks/pages/_app/patient-detail';

const routeApi = getRouteApi('/_app/patients_/$patientId');

export function PatientDetailPage() {
  const loaderData = routeApi.useLoaderData();
  const patientDetail = usePatientDetail(loaderData);
  const isTeethDiagramTab = patientDetail.activeTab === 'teeth-diagram';

  return (
    <PageLayout>
      <div className="flex flex-col h-full w-full">
        <AnimatePresence initial={false}>
          {!isTeethDiagramTab && (
            <motion.div
              key="patient-header"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              style={{ overflow: 'hidden' }}
            >
              <PatientHeader patientDetail={patientDetail} />
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex-1 min-h-0">
          <PatientTabs patientDetail={patientDetail} />
        </div>
      </div>
    </PageLayout>
  );
}
