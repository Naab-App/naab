import { useMemo, useState } from 'react';

import {
  CalendarCheckIcon,
  ChatTeardropTextIcon,
  CreditCardIcon,
  HeartbeatIcon,
  IdentificationCardIcon,
  MapPinLineIcon,
  PhoneCallIcon,
  StethoscopeIcon,
  UserCircleCheckIcon
} from '@phosphor-icons/react';

import {
  PATIENT_APPOINTMENTS,
  PATIENT_INVOICES,
  PATIENT_NOTES,
  PATIENT_PAYMENTS,
  PATIENT_PROFILE,
  PATIENT_SECTIONS,
  PATIENT_TAGS,
  PATIENT_TIMELINE,
  PATIENT_TREATMENT_PLANS
} from '@/constants/pages/_app/patients';
import {
  type AppointmentFormState,
  type AppointmentView,
  type ClinicalNoteView,
  type InvoiceView,
  type OverviewCard,
  type OverviewHighlight,
  type PatientMetric,
  type PatientSectionKey,
  type PatientSectionMeta,
  type PaymentFormState,
  type PaymentView,
  type TreatmentPlanFormState,
  type TreatmentPlanView,
  type PatientTimelineView,
  type Tone
} from '@/@types/pages/_app/patients';

const TONE_BADGE_CLASSES = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-[var(--success-bg)] text-[var(--success)]',
  warning: 'bg-[var(--warning-bg)] text-[var(--warning)]',
  danger: 'bg-[var(--error-bg)] text-[var(--error)]',
  info: 'bg-secondary text-secondary-foreground',
  neutral: 'bg-background-muted text-text-primary'
};

const appointmentStatusMeta = {
  confirmed: { label: 'مؤكد', tone: 'success' as const },
  pending: { label: 'بانتظار التأكيد', tone: 'warning' as const },
  completed: { label: 'منتهٍ', tone: 'primary' as const },
  cancelled: { label: 'ملغي', tone: 'danger' as const }
};

const planStatusMeta = {
  active: { label: 'نشط', tone: 'primary' as const },
  completed: { label: 'مكتمل', tone: 'success' as const },
  paused: { label: 'موقوف مؤقتاً', tone: 'warning' as const }
};

const invoiceStatusMeta = {
  paid: { label: 'مدفوع', tone: 'success' as const },
  pending: { label: 'قيد الدفع', tone: 'warning' as const },
  overdue: { label: 'متأخر', tone: 'danger' as const }
};

const timelineToneByCategory: Record<PatientSectionKey, Tone> = {
  appointments: 'primary',
  billing: 'danger',
  treatmentPlans: 'success',
  notes: 'info',
  overview: 'primary'
};

const formatCurrency = (value: number) =>
  `${value.toLocaleString('ar-SA')} ر.س`;

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('ar-SA', {
    month: 'short',
    day: 'numeric'
  });

const formatFullDate = (value: string) =>
  new Date(value).toLocaleDateString('ar-SA', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

const createTimelineId = (prefix: string) =>
  `${prefix}-${Math.floor(Date.now() + Math.random() * 1000)}`;

export function usePatients() {
  const [activeSection, setActiveSection] =
    useState<PatientSectionKey>('overview');
  const [appointments, setAppointments] = useState(PATIENT_APPOINTMENTS);
  const [treatmentPlans, setTreatmentPlans] =
    useState(PATIENT_TREATMENT_PLANS);
  const [invoices, setInvoices] = useState(PATIENT_INVOICES);
  const [payments, setPayments] = useState(PATIENT_PAYMENTS);
  const [notes, setNotes] = useState(PATIENT_NOTES);
  const [timeline, setTimeline] = useState(PATIENT_TIMELINE);
  const [appointmentDialogOpen, setAppointmentDialogOpen] = useState(false);
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [appointmentForm, setAppointmentForm] = useState<AppointmentFormState>(
    {
      date: PATIENT_APPOINTMENTS[0]?.date ?? '',
      time: PATIENT_APPOINTMENTS[0]?.timeLabel ?? '',
      reason: PATIENT_APPOINTMENTS[0]?.reason ?? '',
      dentist: PATIENT_PROFILE.primaryDentist,
      location: PATIENT_PROFILE.location,
      price: '380'
    }
  );
  const [planForm, setPlanForm] = useState<TreatmentPlanFormState>({
    title: 'خطة ضبط عضّة',
    sessionsTotal: '6',
    startDate: PATIENT_APPOINTMENTS[0]?.date ?? ''
  });
  const [paymentForm, setPaymentForm] = useState<PaymentFormState>({
    amount: '450',
    method: 'بطاقة ائتمانية',
    reference: 'TRX-'
  });
  const [noteForm, setNoteForm] = useState({
    title: 'ملاحظة سريعة',
    body: '',
    tags: 'متابعة'
  });

  const formattedAppointments: AppointmentView[] = useMemo(() => {
    return appointments.map((appointment) => {
      const statusMeta = appointmentStatusMeta[appointment.status];
      return {
        ...appointment,
        formattedDate: `${formatDate(appointment.date)} • ${
          appointment.timeLabel
        }`,
        statusLabel: statusMeta.label,
        statusTone: statusMeta.tone,
        statusBadgeClass: TONE_BADGE_CLASSES[statusMeta.tone],
        priceLabel:
          appointment.price > 0 ? formatCurrency(appointment.price) : 'بدون رسوم'
      };
    });
  }, [appointments]);

  const sortedAppointments = useMemo(() => {
    const today = new Date();
    const upcoming = formattedAppointments
      .filter(
        (appointment) => new Date(appointment.date).getTime() >= today.getTime()
      )
      .sort(
        (a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    const history = formattedAppointments
      .filter(
        (appointment) => new Date(appointment.date).getTime() < today.getTime()
      )
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    return { upcoming, history };
  }, [formattedAppointments]);

  const nextAppointment = useMemo(
    () => sortedAppointments.upcoming[0],
    [sortedAppointments.upcoming]
  );

  const treatmentPlanViews: TreatmentPlanView[] = useMemo(() => {
    return treatmentPlans.map((plan) => {
      const statusMeta = planStatusMeta[plan.status];
      return {
        ...plan,
        progressLabel: `${plan.progress}%`,
        statusLabel: statusMeta.label,
        statusTone: statusMeta.tone,
        statusBadgeClass: TONE_BADGE_CLASSES[statusMeta.tone],
        balanceLabel:
          plan.balance > 0 ? formatCurrency(plan.balance) : 'لا يوجد رصيد',
        sessionsLabel: `${plan.sessionsCompleted} / ${plan.sessionsTotal}`
      };
    });
  }, [treatmentPlans]);

  const invoiceViews: InvoiceView[] = useMemo(() => {
    return invoices.map((invoice) => {
      const statusMeta = invoiceStatusMeta[invoice.status];
      const balance = invoice.amount - invoice.paid;
      return {
        ...invoice,
        issuedLabel: formatDate(invoice.issuedOn),
        dueLabel: formatDate(invoice.dueOn),
        amountLabel: formatCurrency(invoice.amount),
        statusLabel: statusMeta.label,
        statusTone: statusMeta.tone,
        statusBadgeClass: TONE_BADGE_CLASSES[statusMeta.tone],
        balanceLabel: balance > 0 ? formatCurrency(balance) : 'مدفوع'
      };
    });
  }, [invoices]);

  const paymentViews: PaymentView[] = useMemo(() => {
    return payments
      .map((payment) => ({
        ...payment,
        dateLabel: formatFullDate(payment.date),
        amountLabel: formatCurrency(payment.amount)
      }))
      .sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
  }, [payments]);

  const noteViews: ClinicalNoteView[] = useMemo(() => {
    return notes
      .map((note) => ({
        ...note,
        createdLabel: formatFullDate(note.createdAt)
      }))
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [notes]);

  const timelineView: PatientTimelineView[] = useMemo(() => {
    return [...timeline]
      .map((item) => {
        const tone = timelineToneByCategory[item.category] ?? 'primary';
        return {
          ...item,
          tone,
          badgeClass: TONE_BADGE_CLASSES[tone]
        };
      })
      .sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
  }, [timeline]);

  const outstanding = useMemo(
    () =>
      invoices.reduce((total, invoice) => total + (invoice.amount - invoice.paid), 0),
    [invoices]
  );

  const paidTotal = useMemo(
    () => payments.reduce((total, payment) => total + payment.amount, 0),
    [payments]
  );

  const sectionsWithBadges: PatientSectionMeta[] = useMemo(() => {
    return PATIENT_SECTIONS.map((section) => {
      if (section.key === 'appointments') {
        const upcomingCount = sortedAppointments.upcoming.length;
        return {
          ...section,
          badge: upcomingCount > 0 ? `${upcomingCount}` : undefined
        };
      }
      if (section.key === 'treatmentPlans') {
        const activeCount = treatmentPlans.filter((plan) => plan.status === 'active').length;
        return {
          ...section,
          badge: activeCount > 0 ? `${activeCount}` : undefined
        };
      }
      if (section.key === 'billing') {
        return {
          ...section,
          badge: outstanding > 0 ? formatCurrency(outstanding) : 'مدفوع'
        };
      }
      if (section.key === 'notes') {
        return { ...section, badge: `${notes.length}` };
      }
      return section;
    });
  }, [notes.length, outstanding, sortedAppointments.upcoming.length, treatmentPlans]);

  const metrics: PatientMetric[] = useMemo(() => {
    const completedAppointments = appointments.filter(
      (appointment) => appointment.status === 'completed'
    ).length;
    const cancelledAppointments = appointments.filter(
      (appointment) => appointment.status === 'cancelled'
    ).length;
    const activePlan = treatmentPlans.find((plan) => plan.status === 'active');
    const remainingBalance = outstanding > 0 ? formatCurrency(outstanding) : 'لا يوجد رصيد';
    return [
      {
        label: 'زيارات ناجحة',
        value: `${completedAppointments}`,
        hint: 'أحدث زيارة قبل أيام',
        tone: 'success'
      },
      {
        label: 'مواعيد ملغاة',
        value: `${cancelledAppointments}`,
        hint: 'قيد التعويض',
        tone: 'warning'
      },
      {
        label: 'جلسات العلاج الحالية',
        value: activePlan
          ? `${activePlan.sessionsCompleted} / ${activePlan.sessionsTotal}`
          : 'لا يوجد خطة نشطة',
        hint: activePlan ? activePlan.title : 'ابدأ خطة جديدة',
        tone: 'primary'
      },
      {
        label: 'الرصيد المستحق',
        value: remainingBalance,
        hint: `إجمالي المدفوع ${formatCurrency(paidTotal)}`,
        tone: outstanding > 0 ? 'danger' : 'success'
      }
    ];
  }, [appointments, outstanding, paidTotal, treatmentPlans]);

  const overviewHighlights: OverviewHighlight[] = useMemo(() => {
    return [
      {
        label: 'الموعد القادم',
        value: nextAppointment
          ? `${formatDate(nextAppointment.date)} • ${nextAppointment.timeLabel}`
          : 'لا يوجد موعد',
        caption: nextAppointment?.reason ?? 'يمكن جدولة موعد جديد',
        tone: 'primary',
        icon: CalendarCheckIcon
      },
      {
        label: 'الخطة النشطة',
        value:
          treatmentPlanViews.find((plan) => plan.status === 'active')?.title ??
          'لا يوجد خطة نشطة',
        caption:
          treatmentPlanViews.find((plan) => plan.status === 'active')?.progressLabel ??
          'ابدأ خطة جديدة',
        tone: 'success',
        icon: HeartbeatIcon
      },
      {
        label: 'الرصيد المتبقي',
        value: outstanding > 0 ? formatCurrency(outstanding) : 'لا يوجد',
        caption: 'يشمل الفواتير قيد الدفع',
        tone: outstanding > 0 ? 'danger' : 'success',
        icon: CreditCardIcon
      },
      {
        label: 'آخر دفعة',
        value: paymentViews[0]?.amountLabel ?? 'لم يتم الدفع',
        caption: paymentViews[0]?.dateLabel ?? 'يمكن تسجيل دفعة',
        tone: 'primary',
        icon: UserCircleCheckIcon
      }
    ];
  }, [nextAppointment, outstanding, paymentViews, treatmentPlanViews]);

  const overviewCards: OverviewCard[] = useMemo(() => {
    return [
      {
        title: 'مستوى الالتزام',
        metric: `${Math.min(100, payments.length * 12 + 68)}%`,
        hint: 'التزام مرتفع بالمواعيد',
        tone: 'success'
      },
      {
        title: 'التحسن السريري',
        metric:
          treatmentPlanViews.find((plan) => plan.status === 'active')?.progressLabel ??
          '0%',
        hint: 'التحسن خلال آخر 90 يوم',
        tone: 'primary'
      },
      {
        title: 'نقاط التواصل',
        metric: `${notes.length}`,
        hint: 'آخر ملاحظة طبية محدثة',
        tone: 'info'
      }
    ];
  }, [notes.length, payments.length, treatmentPlanViews]);

  const overviewProgressValue = useMemo(() => {
    return (
      treatmentPlanViews.find((plan) => plan.status === 'active')?.progress ?? 0
    );
  }, [treatmentPlanViews]);

  const infoRows = useMemo(() => {
    return [
      {
        icon: IdentificationCardIcon,
        label: 'رقم الملف',
        value: PATIENT_PROFILE.patientId
      },
      {
        icon: PhoneCallIcon,
        label: 'رقم الجوال',
        value: PATIENT_PROFILE.phone
      },
      {
        icon: MapPinLineIcon,
        label: 'الموقع',
        value: PATIENT_PROFILE.location
      },
      {
        icon: ChatTeardropTextIcon,
        label: 'البريد الإلكتروني',
        value: PATIENT_PROFILE.email
      }
    ];
  }, []);

  const vitalsRows = useMemo(() => {
    return [
      {
        icon: HeartbeatIcon,
        label: 'العمر',
        value: `${PATIENT_PROFILE.age} عام`
      },
      {
        icon: StethoscopeIcon,
        label: 'الطبيب المعالج',
        value: PATIENT_PROFILE.primaryDentist
      },
      {
        icon: UserCircleCheckIcon,
        label: 'فصيلة الدم',
        value: PATIENT_PROFILE.bloodType
      },
      {
        icon: CreditCardIcon,
        label: 'شركة التأمين',
        value: PATIENT_PROFILE.insurance
      }
    ];
  }, []);

  const addTimelineItem = (
    title: string,
    description: string,
    category: PatientSectionKey,
    date: string
  ) => {
    setTimeline((current) => [
      {
        id: createTimelineId(category),
        title,
        description,
        date,
        category
      },
      ...current
    ]);
  };

  const handleAppointmentFieldChange = (field: keyof AppointmentFormState, value: string) => {
    setAppointmentForm((current) => ({ ...current, [field]: value }));
  };

  const handlePlanFieldChange = (field: keyof TreatmentPlanFormState, value: string) => {
    setPlanForm((current) => ({ ...current, [field]: value }));
  };

  const handlePaymentFieldChange = (field: keyof PaymentFormState, value: string) => {
    setPaymentForm((current) => ({ ...current, [field]: value }));
  };

  const handleNoteFieldChange = (field: 'title' | 'body' | 'tags', value: string) => {
    setNoteForm((current) => ({ ...current, [field]: value }));
  };

  const scheduleAppointment = () => {
    const newAppointment = {
      id: `APT-${Math.floor(Date.now()).toString().slice(-5)}`,
      date: appointmentForm.date,
      timeLabel: appointmentForm.time,
      dentist: appointmentForm.dentist,
      reason: appointmentForm.reason,
      status: 'confirmed' as const,
      location: appointmentForm.location,
      price: Number(appointmentForm.price) || 0
    };
    setAppointments((current) => [newAppointment, ...current]);
    addTimelineItem(
      'تمت إضافة موعد',
      `${newAppointment.reason} مع ${newAppointment.dentist}`,
      'appointments',
      newAppointment.date
    );
    setAppointmentDialogOpen(false);
  };

  const createTreatmentPlan = () => {
    const sessionsTotal = Number(planForm.sessionsTotal) || 4;
    const newPlan = {
      id: `PLAN-${Math.floor(Date.now()).toString().slice(-3)}`,
      title: planForm.title,
      status: 'active' as const,
      startDate: planForm.startDate,
      progress: 0,
      sessionsCompleted: 0,
      sessionsTotal,
      balance: 0,
      nextStep: 'تحديد الخطوة الأولى'
    };
    setTreatmentPlans((current) => [newPlan, ...current]);
    addTimelineItem(
      'خطة علاجية جديدة',
      newPlan.title,
      'treatmentPlans',
      newPlan.startDate
    );
    setPlanDialogOpen(false);
  };

  const recordPayment = () => {
    const amountValue = Number(paymentForm.amount) || 0;
    const payment = {
      id: `PAY-${Math.floor(Date.now()).toString().slice(-4)}`,
      date: new Date().toISOString().slice(0, 10),
      method: paymentForm.method,
      amount: amountValue,
      reference: paymentForm.reference || 'غير محدد'
    };
    setPayments((current) => [payment, ...current]);
    setInvoices((current) => {
      const cloned = current.map((invoice) => ({ ...invoice }));
      let remaining = amountValue;
      const ordered = [...cloned].sort(
        (a, b) => new Date(a.dueOn).getTime() - new Date(b.dueOn).getTime()
      );
      ordered.forEach((invoice) => {
        if (remaining <= 0) {
          return;
        }
        const due = invoice.amount - invoice.paid;
        if (due <= 0) {
          invoice.status = 'paid';
          return;
        }
        const applied = Math.min(due, remaining);
        invoice.paid += applied;
        remaining -= applied;
        if (invoice.paid >= invoice.amount) {
          invoice.status = 'paid';
        } else if (new Date(invoice.dueOn).getTime() < Date.now()) {
          invoice.status = 'overdue';
        } else {
          invoice.status = 'pending';
        }
      });
      return cloned;
    });
    addTimelineItem(
      'تسجيل دفعة',
      `${formatCurrency(payment.amount)} (${payment.method})`,
      'billing',
      payment.date
    );
    setPaymentDialogOpen(false);
  };

  const addNote = () => {
    const note = {
      id: `NOTE-${Math.floor(Date.now()).toString().slice(-3)}`,
      title: noteForm.title,
      body: noteForm.body || 'تمت إضافة ملاحظة جديدة',
      createdAt: new Date().toISOString().slice(0, 10),
      authorName: PATIENT_PROFILE.primaryDentist,
      authorRole: 'الطبيب المعالج',
      tags: noteForm.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)
    };
    setNotes((current) => [note, ...current]);
    addTimelineItem(
      'ملاحظة جديدة',
      note.title,
      'notes',
      note.createdAt
    );
    setNoteDialogOpen(false);
  };

  const appointmentsSummary = useMemo(() => {
    const upcoming = sortedAppointments.upcoming.length;
    const history = sortedAppointments.history.length;
    const completed = sortedAppointments.history.filter(
      (appointment) => appointment.status === 'completed'
    ).length;
    return { upcoming, history, completed };
  }, [sortedAppointments.history, sortedAppointments.upcoming.length]);

  const treatmentPlansSummary = useMemo(() => {
    const active = treatmentPlans.filter((plan) => plan.status === 'active').length;
    const completed = treatmentPlans.filter((plan) => plan.status === 'completed').length;
    const paused = treatmentPlans.filter((plan) => plan.status === 'paused').length;
    return { active, completed, paused };
  }, [treatmentPlans]);

  return {
    profile: PATIENT_PROFILE,
    tags: PATIENT_TAGS,
    metrics,
    infoRows,
    vitalsRows,
    toneBadgeClasses: TONE_BADGE_CLASSES,
    sections: sectionsWithBadges,
    activeSection,
    setActiveSection,
    overview: {
      highlights: overviewHighlights,
      timeline: timelineView,
      cards: overviewCards,
      progressValue: overviewProgressValue
    },
    appointments: {
      upcoming: sortedAppointments.upcoming,
      history: sortedAppointments.history,
      summary: appointmentsSummary,
      dialog: {
        open: appointmentDialogOpen,
        setOpen: setAppointmentDialogOpen,
        form: appointmentForm,
        onChange: handleAppointmentFieldChange,
        onSubmit: scheduleAppointment
      }
    },
    treatmentPlans: {
      items: treatmentPlanViews,
      summary: treatmentPlansSummary,
      dialog: {
        open: planDialogOpen,
        setOpen: setPlanDialogOpen,
        form: planForm,
        onChange: handlePlanFieldChange,
        onSubmit: createTreatmentPlan
      }
    },
    billing: {
      invoices: invoiceViews,
      payments: paymentViews,
      outstanding: formatCurrency(outstanding),
      paid: formatCurrency(paidTotal),
      dialog: {
        open: paymentDialogOpen,
        setOpen: setPaymentDialogOpen,
        form: paymentForm,
        onChange: handlePaymentFieldChange,
        onSubmit: recordPayment
      }
    },
    notes: {
      items: noteViews,
      dialog: {
        open: noteDialogOpen,
        setOpen: setNoteDialogOpen,
        form: noteForm,
        onChange: handleNoteFieldChange,
        onSubmit: addNote
      }
    },
    nextAppointment
  };
}

export type PatientsHook = ReturnType<typeof usePatients>;

