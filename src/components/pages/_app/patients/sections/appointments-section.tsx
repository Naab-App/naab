import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type PatientsHook } from '@/hooks/pages/_app/patients/patients';
import { cn } from '@/utils/common';

interface AppointmentsSectionProps {
  patients: PatientsHook;
}

interface AppointmentsSectionComponentProps {
  props: AppointmentsSectionProps;
}

export function AppointmentsSection(props: AppointmentsSectionComponentProps) {
  const patients = props.props.patients;
  const dialog = patients.appointments.dialog;
  const form = dialog.form;
  return (
    <div className="flex flex-col gap-y-3">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-y-1">
          <p className="text-base font-semibold text-text-primary">المواعيد</p>
          <p className="text-xs text-text-secondary">
            {patients.appointments.summary.upcoming} مواعيد قادمة ·{' '}
            {patients.appointments.summary.completed} مكتملة
          </p>
        </div>
        <Dialog open={dialog.open} onOpenChange={dialog.setOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" className="rounded-full h-10 px-4">
              جدولة موعد
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>موعد جديد</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="date">التاريخ</Label>
                  <Input
                    id="date"
                    type="date"
                    value={form.date}
                    onChange={(event) =>
                      dialog.onChange('date', event.target.value)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="time">الوقت</Label>
                  <Input
                    id="time"
                    type="time"
                    value={form.time}
                    onChange={(event) =>
                      dialog.onChange('time', event.target.value)
                    }
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="reason">سبب الزيارة</Label>
                <Input
                  id="reason"
                  value={form.reason}
                  onChange={(event) =>
                    dialog.onChange('reason', event.target.value)
                  }
                  placeholder="تنظيف، متابعة، استشارة..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="dentist">الطبيب</Label>
                  <Input
                    id="dentist"
                    value={form.dentist}
                    onChange={(event) =>
                      dialog.onChange('dentist', event.target.value)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="location">الموقع</Label>
                  <Input
                    id="location"
                    value={form.location}
                    onChange={(event) =>
                      dialog.onChange('location', event.target.value)
                    }
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="price">الرسوم</Label>
                <Input
                  id="price"
                  type="number"
                  value={form.price}
                  onChange={(event) =>
                    dialog.onChange('price', event.target.value)
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="primary" className="rounded-full px-4" onClick={dialog.onSubmit}>
                حفظ الموعد
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card className="p-4 gap-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-text-primary">القادمة</p>
            <span className="text-xs text-text-secondary">
              {patients.appointments.upcoming.length} موعد
            </span>
          </div>
          <div className="flex flex-col gap-y-2 max-h-96 overflow-y-auto hide-scrollbar">
            {patients.appointments.upcoming.map((appointment) => (
              <div
                key={appointment.id}
                className="flex items-start gap-3 rounded-lg border border-border-default/70 bg-background-base px-3 py-3"
              >
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-sm font-semibold text-text-primary">
                    {appointment.reason}
                  </p>
                  <p className="text-xs text-text-secondary">{appointment.dentist}</p>
                  <p className="text-xs text-text-secondary">{appointment.location}</p>
                </div>
                <div className="ms-auto flex flex-col items-end gap-y-1">
                  <span className="text-xs text-text-secondary">{appointment.formattedDate}</span>
                  <span
                    className={cn(
                      'rounded-full px-3 py-1 text-xs',
                      appointment.statusBadgeClass
                    )}
                  >
                    {appointment.statusLabel}
                  </span>
                  <span className="text-xs text-text-secondary">{appointment.priceLabel}</span>
                </div>
              </div>
            ))}
            {!patients.appointments.upcoming.length && (
              <p className="text-xs text-text-secondary">لا توجد مواعيد قادمة.</p>
            )}
          </div>
        </Card>
        <Card className="p-4 gap-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-text-primary">السجل</p>
            <span className="text-xs text-text-secondary">
              {patients.appointments.history.length} موعد سابق
            </span>
          </div>
          <div className="flex flex-col gap-y-2 max-h-96 overflow-y-auto hide-scrollbar">
            {patients.appointments.history.map((appointment) => (
              <div
                key={appointment.id}
                className="flex items-start gap-3 rounded-lg border border-border-default/70 bg-background-base px-3 py-3"
              >
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-sm font-semibold text-text-primary">
                    {appointment.reason}
                  </p>
                  <p className="text-xs text-text-secondary">{appointment.dentist}</p>
                  <p className="text-xs text-text-secondary">{appointment.location}</p>
                </div>
                <div className="ms-auto flex flex-col items-end gap-y-1">
                  <span className="text-xs text-text-secondary">{appointment.formattedDate}</span>
                  <span
                    className={cn(
                      'rounded-full px-3 py-1 text-xs',
                      appointment.statusBadgeClass
                    )}
                  >
                    {appointment.statusLabel}
                  </span>
                  <span className="text-xs text-text-secondary">{appointment.priceLabel}</span>
                </div>
              </div>
            ))}
            {!patients.appointments.history.length && (
              <p className="text-xs text-text-secondary">لا يوجد سجل مواعيد بعد.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

