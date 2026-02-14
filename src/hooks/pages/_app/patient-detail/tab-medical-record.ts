import { useState } from 'react';

export type ToothStatus = 'healthy' | 'warning' | 'danger';

export interface ToothTreatment {
  id: string;
  date: Date;
  conditionKey: string;
  treatmentKey: string;
  dentist: string;
  status: 'done' | 'pending';
  reasonKey?: string;
  noteKeys: string[];
}

export interface ToothData {
  number: number;
  nameKey: string;
  status: ToothStatus;
  conditionKey?: string;
  treatments: ToothTreatment[];
}

export interface ToothStatusInfo {
  number: number;
  status: ToothStatus;
  nameKey: string;
  conditionKey?: string;
  hasTreatments: boolean;
}

const MOCK_TEETH_DATA: Record<number, ToothData> = {
  22: {
    number: 22,
    nameKey: 'patientDetail.medicalRecord.teeth.22',
    status: 'warning',
    conditionKey: 'patientDetail.medicalRecord.conditions.caries',
    treatments: [
      {
        id: '1',
        date: new Date(2024, 2, 3),
        conditionKey: 'patientDetail.medicalRecord.conditions.caries',
        treatmentKey: 'patientDetail.medicalRecord.treatments.toothFilling',
        dentist: 'د. أحمد حسن',
        status: 'done',
        noteKeys: ['patientDetail.medicalRecord.notes.advancedDecay']
      },
      {
        id: '2',
        date: new Date(2024, 3, 12),
        conditionKey: 'patientDetail.medicalRecord.conditions.caries',
        treatmentKey: 'patientDetail.medicalRecord.treatments.toothFilling',
        dentist: 'د. أحمد حسن',
        status: 'pending',
        reasonKey: 'patientDetail.medicalRecord.reasons.notEnoughTime',
        noteKeys: ['patientDetail.medicalRecord.notes.decayInPulp']
      }
    ]
  },
  21: {
    number: 21,
    nameKey: 'patientDetail.medicalRecord.teeth.21',
    status: 'healthy',
    treatments: [
      {
        id: '3',
        date: new Date(2024, 1, 15),
        conditionKey: 'patientDetail.medicalRecord.conditions.fracture',
        treatmentKey: 'patientDetail.medicalRecord.treatments.crownPlacement',
        dentist: 'د. سارة علي',
        status: 'done',
        noteKeys: ['patientDetail.medicalRecord.notes.minorChipRepaired']
      }
    ]
  },
  16: {
    number: 16,
    nameKey: 'patientDetail.medicalRecord.teeth.16',
    status: 'danger',
    conditionKey: 'patientDetail.medicalRecord.conditions.rootCanal',
    treatments: [
      {
        id: '4',
        date: new Date(2024, 0, 20),
        conditionKey: 'patientDetail.medicalRecord.conditions.rootCanal',
        treatmentKey:
          'patientDetail.medicalRecord.treatments.endodonticTherapy',
        dentist: 'د. عمر خالد',
        status: 'done',
        noteKeys: [
          'patientDetail.medicalRecord.notes.successfulTreatment',
          'patientDetail.medicalRecord.notes.followUpIn6Months'
        ]
      }
    ]
  },
  36: {
    number: 36,
    nameKey: 'patientDetail.medicalRecord.teeth.36',
    status: 'warning',
    conditionKey: 'patientDetail.medicalRecord.conditions.caries',
    treatments: [
      {
        id: '5',
        date: new Date(2024, 4, 5),
        conditionKey: 'patientDetail.medicalRecord.conditions.caries',
        treatmentKey: 'patientDetail.medicalRecord.treatments.toothFilling',
        dentist: 'د. أحمد حسن',
        status: 'pending',
        noteKeys: ['patientDetail.medicalRecord.notes.decayInPulp']
      }
    ]
  },
  45: {
    number: 45,
    nameKey: 'patientDetail.medicalRecord.teeth.45',
    status: 'danger',
    conditionKey: 'patientDetail.medicalRecord.conditions.fracture',
    treatments: [
      {
        id: '6',
        date: new Date(2024, 5, 10),
        conditionKey: 'patientDetail.medicalRecord.conditions.fracture',
        treatmentKey: 'patientDetail.medicalRecord.treatments.crownPlacement',
        dentist: 'د. سارة علي',
        status: 'pending',
        noteKeys: []
      }
    ]
  }
};

const getToothStatusInfo = (toothNumber: number): ToothStatusInfo => {
  const toothData = MOCK_TEETH_DATA[toothNumber];
  if (toothData) {
    return {
      number: toothNumber,
      status: toothData.status,
      nameKey: toothData.nameKey,
      conditionKey: toothData.conditionKey,
      hasTreatments: toothData.treatments.length > 0
    };
  }

  return {
    number: toothNumber,
    status: 'healthy',
    nameKey: `patientDetail.medicalRecord.teeth.${toothNumber}`,
    hasTreatments: false
  };
};

export type TabMedicalRecordHook = ReturnType<typeof useTabMedicalRecord>;

export function useTabMedicalRecord() {
  const [selectedTooth, setSelectedTooth] = useState<number | null>(22);

  const selectedToothData = selectedTooth
    ? MOCK_TEETH_DATA[selectedTooth] || null
    : null;

  const handleToothSelect = (toothNumber: number) => {
    setSelectedTooth(toothNumber);
  };

  const teethData = MOCK_TEETH_DATA;

  const allTeethWithTreatments = Object.values(MOCK_TEETH_DATA).filter(
    (tooth) => tooth.treatments.length > 0
  );

  return {
    selectedTooth,
    selectedToothData,
    handleToothSelect,
    getToothStatusInfo,
    teethData,
    allTeethWithTreatments
  };
}
