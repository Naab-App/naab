import {
  type Appointment,
  type ClinicalNote,
  type Invoice,
  type PatientMetric,
  type PatientProfile,
  type PatientSectionMeta,
  type PatientTag,
  type PatientTimelineItem,
  type Payment,
  type TreatmentPlan
} from '@/@types/pages/_app/patients';

export const PATIENT_SECTIONS: PatientSectionMeta[] = [
  { key: 'overview', label: 'نظرة عامة' },
  { key: 'appointments', label: 'المواعيد' },
  { key: 'treatmentPlans', label: 'الخطط العلاجية' },
  { key: 'billing', label: 'الفواتير والدفعات' },
  { key: 'notes', label: 'الملاحظات' }
];

export const PATIENT_PROFILE: PatientProfile = {
  name: 'ريم الزهراني',
  patientId: 'PT-2048',
  avatarInitials: 'ر ز',
  avatarColor: 'bg-primary/10 text-primary',
  statusLabel: 'خطة علاجية نشطة',
  statusTone: 'success',
  age: 32,
  gender: 'female',
  bloodType: 'O+',
  primaryDentist: 'د. ليان القحطاني',
  joinedAt: '2023-08-12',
  lastVisit: '2025-11-22',
  phone: '+966 55 456 8821',
  email: 'reem.alzahrani@dms.com',
  location: 'الرياض - حي الياسمين',
  insurance: 'تعاونية للتأمين'
};

export const PATIENT_TAGS: PatientTag[] = [
  { label: 'خطر سكري', tone: 'warning' },
  { label: 'حساسية بنسلين', tone: 'danger' },
  { label: 'جلسة متابعة بعد أسبوع', tone: 'info' }
];

export const PATIENT_METRICS: PatientMetric[] = [
  { label: 'زيارات ناجحة', value: '18', hint: 'أحدث زيارة قبل 3 أيام', tone: 'success' },
  { label: 'مواعيد ملغاة', value: '2', hint: 'تم التعويض بموعد قريب', tone: 'warning' },
  { label: 'جلسات العلاج الحالية', value: '5 / 8', hint: 'جلسة اليوم الرابعة', tone: 'primary' },
  { label: 'الرصيد المستحق', value: '1,450 ر.س', hint: 'آخر دفعة 500 ر.س', tone: 'danger' }
];

export const PATIENT_TIMELINE: PatientTimelineItem[] = [
  {
    id: 'timeline-1',
    title: 'دفعة مكتملة',
    description: 'تم تسجيل دفعة 500 ر.س بواسطة البطاقة',
    date: '2025-11-24',
    category: 'billing'
  },
  {
    id: 'timeline-2',
    title: 'جلسة علاجية',
    description: 'متابعة تقويم مع د. ليان القحطاني',
    date: '2025-11-22',
    category: 'treatmentPlans'
  },
  {
    id: 'timeline-3',
    title: 'إصدار فاتورة',
    description: 'فاتورة خطة تقويم الأسنان',
    date: '2025-11-20',
    category: 'billing'
  },
  {
    id: 'timeline-4',
    title: 'ملاحظة طبية',
    description: 'توصية باستخدام واقي ليلي للأسنان',
    date: '2025-11-10',
    category: 'notes'
  }
];

export const PATIENT_APPOINTMENTS: Appointment[] = [
  {
    id: 'APT-3012',
    date: '2025-12-05',
    timeLabel: '05:30 م',
    dentist: 'د. ليان القحطاني',
    reason: 'جلسة متابعة تقويم',
    status: 'confirmed',
    location: 'العيادة الرئيسية - غرفة 3',
    price: 380,
    note: 'يجب عمل أشعة بانوراما قبل الدخول'
  },
  {
    id: 'APT-2970',
    date: '2025-11-30',
    timeLabel: '02:00 م',
    dentist: 'د. علي السويلم',
    reason: 'تنظيف دوري وتلميع',
    status: 'pending',
    location: 'العيادة الرئيسية - غرفة 2',
    price: 250
  },
  {
    id: 'APT-2881',
    date: '2025-11-22',
    timeLabel: '06:15 م',
    dentist: 'د. ليان القحطاني',
    reason: 'شد تقويم ومراجعة ضغط',
    status: 'completed',
    location: 'العيادة الرئيسية - غرفة 3',
    price: 0
  },
  {
    id: 'APT-2804',
    date: '2025-11-02',
    timeLabel: '01:00 م',
    dentist: 'د. رغد العسيري',
    reason: 'حشو عصب سن 26',
    status: 'completed',
    location: 'الفرع الشمالي - غرفة 5',
    price: 620
  },
  {
    id: 'APT-2701',
    date: '2025-10-18',
    timeLabel: '12:30 م',
    dentist: 'د. عبدالعزيز الشهري',
    reason: 'استشارة حساسية لثوية',
    status: 'cancelled',
    location: 'الفرع الشمالي - غرفة 1',
    price: 0
  }
];

export const PATIENT_TREATMENT_PLANS: TreatmentPlan[] = [
  {
    id: 'PLAN-184',
    title: 'خطة تقويم شاملة',
    status: 'active',
    startDate: '2025-08-15',
    progress: 62,
    sessionsCompleted: 5,
    sessionsTotal: 8,
    balance: 1450,
    nextStep: 'تغيير الأسلاك ومتابعة الالتئام'
  },
  {
    id: 'PLAN-142',
    title: 'علاج عصب سن 26',
    status: 'completed',
    startDate: '2025-09-01',
    endDate: '2025-10-05',
    progress: 100,
    sessionsCompleted: 3,
    sessionsTotal: 3,
    balance: 0,
    nextStep: 'مراجعة بعد ستة أشهر'
  },
  {
    id: 'PLAN-090',
    title: 'تبييض منزلي مع قوالب',
    status: 'paused',
    startDate: '2025-06-10',
    progress: 40,
    sessionsCompleted: 2,
    sessionsTotal: 5,
    balance: 320,
    nextStep: 'استئناف بعد انتهاء خطة التقويم'
  }
];

export const PATIENT_INVOICES: Invoice[] = [
  {
    id: 'INV-9821',
    issuedOn: '2025-11-20',
    dueOn: '2025-12-05',
    amount: 1850,
    paid: 500,
    status: 'pending',
    service: 'خطة تقويم شاملة'
  },
  {
    id: 'INV-9740',
    issuedOn: '2025-10-05',
    dueOn: '2025-10-20',
    amount: 620,
    paid: 620,
    status: 'paid',
    service: 'حشو عصب سن 26'
  },
  {
    id: 'INV-9633',
    issuedOn: '2025-09-01',
    dueOn: '2025-09-20',
    amount: 950,
    paid: 950,
    status: 'paid',
    service: 'خطة تبييض منزلي'
  },
  {
    id: 'INV-9514',
    issuedOn: '2025-06-10',
    dueOn: '2025-07-01',
    amount: 320,
    paid: 0,
    status: 'overdue',
    service: 'تجهيز قوالب تبييض'
  }
];

export const PATIENT_PAYMENTS: Payment[] = [
  {
    id: 'PAY-4410',
    date: '2025-11-24',
    method: 'بطاقة ائتمانية',
    amount: 500,
    reference: 'TRX-8821'
  },
  {
    id: 'PAY-4177',
    date: '2025-09-18',
    method: 'تحويل بنكي',
    amount: 950,
    reference: 'TRX-7729'
  }
];

export const PATIENT_NOTES: ClinicalNote[] = [
  {
    id: 'NOTE-188',
    title: 'ملاحظات بعد الجلسة الرابعة',
    body: 'استجابة ممتازة للأسلاك الجديدة. المريض يلتزم بالتعليمات ويحتاج إلى مراجعة ضغط في الزيارة القادمة.',
    createdAt: '2025-11-22',
    authorName: 'د. ليان القحطاني',
    authorRole: 'تقويم أسنان',
    tags: ['تقويم', 'متابعة']
  },
  {
    id: 'NOTE-173',
    title: 'تعليمات واقي ليلي',
    body: 'تزويد المريض بقالب واقي ليلي بسبب صرير الأسنان. التأكيد على الاستخدام المنتظم لمدة أسبوعين.',
    createdAt: '2025-11-10',
    authorName: 'د. عبدالعزيز الشهري',
    authorRole: 'استشاري طب أسنان',
    tags: ['صرير', 'وقاية']
  },
  {
    id: 'NOTE-150',
    title: 'حساسية بنسلين',
    body: 'تأكيد الحساسية من البنسلين. استخدام كليندامايسين كمضاد حيوي بديل عند الحاجة.',
    createdAt: '2025-09-02',
    authorName: 'د. رغد العسيري',
    authorRole: 'علاج جذور',
    tags: ['حساسية', 'دواء']
  }
];

