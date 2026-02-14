export type CustomerStatusType =
  | 'new'
  | 'returning'
  | 'underTreatment'
  | 'completed';

export interface CustomerBreakdownItem {
  key: CustomerStatusType;
  label: string;
  shortLabel: string;
  color: string;
  value: number;
  formattedValue: string;
}

export type CustomerBreakdownChartDatum = {
  label: string;
} & Record<CustomerStatusType, number>;
