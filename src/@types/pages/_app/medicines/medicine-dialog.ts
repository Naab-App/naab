export interface MedicineDialogTarget {
  id: string;
  name: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
}
