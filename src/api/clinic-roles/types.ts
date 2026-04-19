export interface ClinicRole {
  _id: string;
  _creationTime: number;
  name: string;
  description?: string;
  clinicId: string | null;
  isSystem: boolean;
  permissions: string[];
}
