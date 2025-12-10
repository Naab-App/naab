import { useState } from 'react';

export interface PatientTypeData {
  subject: string;
  A: number;
  fullMark: number;
}

const INITIAL_DATA: PatientTypeData[] = [
  { subject: 'general', A: 120, fullMark: 150 },
  { subject: 'specialist', A: 98, fullMark: 150 },
  { subject: 'emergency', A: 86, fullMark: 150 },
  { subject: 'checkup', A: 99, fullMark: 150 },
  { subject: 'surgery', A: 85, fullMark: 150 },
  { subject: 'telehealth', A: 65, fullMark: 150 }
];

export function usePatientTypeRadar() {
  const [data] = useState<PatientTypeData[]>(INITIAL_DATA);

  return {
    data
  };
}
