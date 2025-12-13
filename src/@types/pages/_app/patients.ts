import { type Icon } from '@phosphor-icons/react';

export type PatientSectionKey =
  | 'overview'
  | 'appointments'
  | 'treatmentPlans'
  | 'billing'
  | 'notes';

export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export type PatientProfile = {
  name: string;
  patientId: string;
  avatarInitials: string;
  avatarColor: string;
  statusLabel: string;
  statusTone: Tone;
  age: number;
  gender: 'male' | 'female';
  bloodType: string;
  primaryDentist: string;
  joinedAt: string;
  lastVisit: string;
  phone: string;
  email: string;
  location: string;
  insurance: string;
};

export type PatientTag = {
  label: string;
  tone: Tone;
};

export type PatientMetric = {
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
};

export type PatientSectionMeta = {
  key: PatientSectionKey;
  label: string;
  badge?: string;
};

export type PatientTimelineItem = {
  id: string;
  title: string;
  description: string;
  date: string;
  category: PatientSectionKey;
};

export type PatientTimelineView = PatientTimelineItem & {
  tone: Tone;
  badgeClass: string;
};

export type AppointmentStatus = 'confirmed' | 'completed' | 'cancelled' | 'pending';

export type Appointment = {
  id: string;
  date: string;
  timeLabel: string;
  dentist: string;
  reason: string;
  status: AppointmentStatus;
  location: string;
  price: number;
  note?: string;
};

export type AppointmentView = Appointment & {
  formattedDate: string;
  statusLabel: string;
  statusTone: Tone;
  statusBadgeClass: string;
  priceLabel: string;
};

export type AppointmentFormState = {
  date: string;
  time: string;
  reason: string;
  dentist: string;
  location: string;
  price: string;
};

export type TreatmentPlanStatus = 'active' | 'completed' | 'paused';

export type TreatmentPlan = {
  id: string;
  title: string;
  status: TreatmentPlanStatus;
  startDate: string;
  endDate?: string;
  progress: number;
  sessionsCompleted: number;
  sessionsTotal: number;
  balance: number;
  nextStep: string;
};

export type TreatmentPlanView = TreatmentPlan & {
  progressLabel: string;
  statusLabel: string;
  statusTone: Tone;
  statusBadgeClass: string;
  balanceLabel: string;
  sessionsLabel: string;
};

export type TreatmentPlanFormState = {
  title: string;
  sessionsTotal: string;
  startDate: string;
};

export type InvoiceStatus = 'paid' | 'pending' | 'overdue';

export type Invoice = {
  id: string;
  issuedOn: string;
  dueOn: string;
  amount: number;
  paid: number;
  status: InvoiceStatus;
  service: string;
};

export type InvoiceView = Invoice & {
  issuedLabel: string;
  dueLabel: string;
  amountLabel: string;
  statusLabel: string;
  statusTone: Tone;
  statusBadgeClass: string;
  balanceLabel: string;
};

export type Payment = {
  id: string;
  date: string;
  method: string;
  amount: number;
  reference: string;
};

export type PaymentView = Payment & {
  dateLabel: string;
  amountLabel: string;
};

export type PaymentFormState = {
  amount: string;
  method: string;
  reference: string;
};

export type ClinicalNote = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  authorName: string;
  authorRole: string;
  tags: string[];
};

export type ClinicalNoteView = ClinicalNote & {
  createdLabel: string;
};

export type OverviewHighlight = {
  label: string;
  value: string;
  caption: string;
  tone: Tone;
  icon: Icon;
};

export type OverviewCard = {
  title: string;
  metric: string;
  hint: string;
  tone: Tone;
};

