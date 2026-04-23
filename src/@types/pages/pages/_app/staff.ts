export interface StaffPageMemberRow {
  id: string;
  userId: string;
  role: string;
  createdAt: Date;
  user?: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
}

export interface StaffPagePendingRow {
  id: string;
  email: string;
  role: string;
  status: 'pending';
  expiresAt: Date;
  organizationId: string;
  inviterId: string;
}

export interface StaffPageDentistRow {
  id: string;
  userId: string;
  commissionRate: number;
  color: string;
}
