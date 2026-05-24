import { type ReactNode, memo, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import { TabInvoices } from '@/components/pages/_app/patient-detail/tab-invoices';
import { TabPatientInformation } from '@/components/pages/_app/patient-detail/tab-patient-information/tab-patient-information';
import { TabPrescriptions } from '@/components/pages/_app/patient-detail/tab-prescriptions';
import { TabTeethDiagram } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { TabVisitHistory } from '@/components/pages/_app/patient-detail/tab-visit-history';
import type {
  PatientDetailHook,
  PatientDetailTab
} from '@/hooks/pages/_app/patient-detail';
import { canAccessPatientDetailTab } from '@/hooks/pages/_app/patient-detail/patient-detail-permissions';
import type { PatientInvoicesPageHook } from '@/hooks/pages/_app/patient-detail/patient-invoices-page';
import type { PrescriptionsTableHook } from '@/hooks/pages/_app/patient-detail/prescriptions-table';
import type { StandaloneTreatmentDialogHook } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import type { TabPatientInformationPageHook } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import type { TabTeethDiagramHook } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TabVisitHistoryHook } from '@/hooks/pages/_app/patient-detail/tab-visit-history';
import { useUserPreferencesStore } from '@/stores/user-preferences';

interface PatientTabsProps {
  patientDetail: PatientDetailHook;
  patientInformationPage: TabPatientInformationPageHook;
  tabTeethDiagram: TabTeethDiagramHook;
  tabVisitHistory: TabVisitHistoryHook;
  patientInvoicesPage: PatientInvoicesPageHook;
  prescriptionsTable: PrescriptionsTableHook;
  standaloneTreatmentDialog: StandaloneTreatmentDialogHook;
  onOpenStockDialog: () => void;
  onPrefetchEquipmentStockDialog?: () => void;
}

function PatientTabsComponent(props: PatientTabsProps) {
  const { t } = useTranslation();
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const isTeethDiagram = props.patientDetail.activeTab === 'teeth-diagram';
  const tabs: Tab[] = useMemo(() => {
    const allTabs: Tab[] = [
      {
        label: t('patientDetail.tabs.patientInformation'),
        value: 'patient-information'
      },
      { label: t('patientDetail.tabs.invoices'), value: 'invoices' },
      {
        label: t('patientDetail.tabs.visitHistory'),
        value: 'visit-history'
      },
      {
        label: t('patientDetail.tabs.teethDiagram'),
        value: 'teeth-diagram'
      },
      {
        label: t('patientDetail.tabs.prescriptions'),
        value: 'prescriptions'
      }
    ];

    const access = props.patientDetail.tabAccessRights;
    let filteredTabs = allTabs.filter((tab) =>
      canAccessPatientDetailTab(tab.value as PatientDetailTab, access)
    );

    if (!useVisits) {
      filteredTabs = filteredTabs.filter(
        (tab) => tab.value !== 'visit-history'
      );
    }

    return filteredTabs;
  }, [props.patientDetail.tabAccessRights, t, useVisits]);

  const canShowClinicalPanels =
    useVisits && props.patientDetail.tabAccessRights.canViewClinical;
  const shouldShowTabSelector =
    tabs.length !== 1 || tabs[0]?.value !== 'patient-information';
  const setActiveTab = props.patientDetail.setActiveTab;

  const handleTabChange = useCallback(
    (value: string) => {
      setActiveTab(value as PatientDetailTab);
    },
    [setActiveTab]
  );
  const patientInformationTab = (
    <TabPatientInformation page={props.patientInformationPage} />
  );

  const tabContentByValue: Record<PatientDetailTab, ReactNode> = {
    'patient-information': patientInformationTab,
    'teeth-diagram': canShowClinicalPanels ? (
      <TabTeethDiagram
        tabTeethDiagram={props.tabTeethDiagram}
        standaloneTreatmentDialog={props.standaloneTreatmentDialog}
        onOpenStockDialog={props.onOpenStockDialog}
        onPrefetchEquipmentStockDialog={props.onPrefetchEquipmentStockDialog}
      />
    ) : (
      patientInformationTab
    ),
    'visit-history': canShowClinicalPanels ? (
      <TabVisitHistory
        patientDetail={props.patientDetail}
        tabVisitHistory={props.tabVisitHistory}
      />
    ) : (
      patientInformationTab
    ),
    invoices: <TabInvoices patientInvoicesPage={props.patientInvoicesPage} />,
    prescriptions: (
      <TabPrescriptions prescriptionsTable={props.prescriptionsTable} />
    )
  };

  return (
    <div
      className={
        isTeethDiagram
          ? 'flex flex-col h-full overflow-hidden'
          : 'flex flex-col h-full overflow-hidden px-4'
      }
    >
      {shouldShowTabSelector && (
        <div
          className={
            isTeethDiagram
              ? 'relative z-20 shrink-0 bg-background'
              : 'relative z-20 -mx-4 shrink-0 bg-background'
          }
        >
          <Tabs
            tabs={tabs}
            activeTab={props.patientDetail.activeTab}
            onTabChange={handleTabChange}
            showAllTab={false}
            noNegativeMargin
          />
        </div>
      )}
      <div className="flex flex-col flex-1 min-h-0">
        {tabContentByValue[props.patientDetail.activeTab] ??
          patientInformationTab}
      </div>
    </div>
  );
}

function arePatientTabsPropsEqual(
  prev: PatientTabsProps,
  next: PatientTabsProps
) {
  if (
    prev.patientDetail.activeTab !== next.patientDetail.activeTab ||
    prev.patientDetail.tabAccessRights !== next.patientDetail.tabAccessRights ||
    prev.patientDetail.setActiveTab !== next.patientDetail.setActiveTab
  ) {
    return false;
  }

  switch (prev.patientDetail.activeTab) {
    case 'patient-information':
      return arePatientInformationPagesEqual(
        prev.patientInformationPage,
        next.patientInformationPage
      );
    case 'teeth-diagram':
      return (
        prev.tabTeethDiagram === next.tabTeethDiagram &&
        prev.standaloneTreatmentDialog === next.standaloneTreatmentDialog &&
        prev.onOpenStockDialog === next.onOpenStockDialog &&
        prev.onPrefetchEquipmentStockDialog ===
          next.onPrefetchEquipmentStockDialog
      );
    case 'visit-history':
      return (
        prev.patientDetail.patientId === next.patientDetail.patientId &&
        prev.patientDetail.patient === next.patientDetail.patient &&
        prev.tabVisitHistory === next.tabVisitHistory
      );
    case 'invoices':
      return prev.patientInvoicesPage === next.patientInvoicesPage;
    case 'prescriptions':
      return prev.prescriptionsTable === next.prescriptionsTable;
    default:
      return false;
  }
}

function arePatientInformationPagesEqual(
  prev: TabPatientInformationPageHook,
  next: TabPatientInformationPageHook
) {
  return (
    prev.sections === next.sections &&
    prev.canViewAttachments === next.canViewAttachments &&
    prev.canUploadAttachments === next.canUploadAttachments &&
    prev.openUploadDialog === next.openUploadDialog &&
    arePatientAttachmentsEqual(prev, next) &&
    areAttachmentsSectionEqual(prev, next)
  );
}

function arePatientAttachmentsEqual(
  prev: TabPatientInformationPageHook,
  next: TabPatientInformationPageHook
) {
  return (
    prev.patientAttachments.attachments ===
      next.patientAttachments.attachments &&
    prev.patientAttachments.isUploading ===
      next.patientAttachments.isUploading &&
    prev.patientAttachments.isLoading === next.patientAttachments.isLoading &&
    prev.patientAttachments.fetchNextAttachmentsPage ===
      next.patientAttachments.fetchNextAttachmentsPage &&
    prev.patientAttachments.hasNextAttachmentsPage ===
      next.patientAttachments.hasNextAttachmentsPage &&
    prev.patientAttachments.isFetchingNextAttachmentsPage ===
      next.patientAttachments.isFetchingNextAttachmentsPage &&
    prev.patientAttachments.isBulkDeleting ===
      next.patientAttachments.isBulkDeleting &&
    prev.patientAttachments.typeLabels === next.patientAttachments.typeLabels &&
    prev.patientAttachments.formatFileSize ===
      next.patientAttachments.formatFileSize &&
    prev.patientAttachments.requestDelete ===
      next.patientAttachments.requestDelete
  );
}

function areAttachmentsSectionEqual(
  prev: TabPatientInformationPageHook,
  next: TabPatientInformationPageHook
) {
  return (
    prev.attachmentsSection.canView === next.attachmentsSection.canView &&
    prev.attachmentsSection.canUpload === next.attachmentsSection.canUpload &&
    prev.attachmentsSection.canDelete === next.attachmentsSection.canDelete &&
    prev.attachmentsSection.handleAttachmentClick ===
      next.attachmentsSection.handleAttachmentClick &&
    prev.attachmentsSection.isStorageFull ===
      next.attachmentsSection.isStorageFull &&
    prev.attachmentsSection.storageMessage ===
      next.attachmentsSection.storageMessage &&
    prev.attachmentsSection.hasAttachments ===
      next.attachmentsSection.hasAttachments &&
    prev.attachmentsSection.selectedImageAttachmentCount ===
      next.attachmentsSection.selectedImageAttachmentCount &&
    prev.attachmentsSection.hasSelectedImageAttachments ===
      next.attachmentsSection.hasSelectedImageAttachments &&
    prev.attachmentsSection.isAttachmentSelected ===
      next.attachmentsSection.isAttachmentSelected &&
    prev.attachmentsSection.requestBulkDelete ===
      next.attachmentsSection.requestBulkDelete
  );
}

export const PatientTabs = memo(PatientTabsComponent, arePatientTabsPropsEqual);
