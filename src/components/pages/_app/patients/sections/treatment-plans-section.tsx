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
import { Progress } from '@/components/ui/progress';
import { type PatientsHook } from '@/hooks/pages/_app/patients/patients';
import { cn } from '@/utils/common';

interface TreatmentPlansSectionProps {
  patients: PatientsHook;
}

interface TreatmentPlansSectionComponentProps {
  props: TreatmentPlansSectionProps;
}

export function TreatmentPlansSection(props: TreatmentPlansSectionComponentProps) {
  const patients = props.props.patients;
  const dialog = patients.treatmentPlans.dialog;
  const form = dialog.form;
  return (
    <div className="flex flex-col gap-y-3">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-y-1">
          <p className="text-base font-semibold text-text-primary">الخطط العلاجية</p>
          <p className="text-xs text-text-secondary">
            {patients.treatmentPlans.summary.active} خطة نشطة ·{' '}
            {patients.treatmentPlans.summary.completed} مكتملة
          </p>
        </div>
        <Dialog open={dialog.open} onOpenChange={dialog.setOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" className="rounded-full h-10 px-4">
              إضافة خطة
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>خطة علاجية جديدة</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="plan-title">العنوان</Label>
                <Input
                  id="plan-title"
                  value={form.title}
                  onChange={(event) =>
                    dialog.onChange('title', event.target.value)
                  }
                  placeholder="مثال: خطة ضبط العضّة"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="plan-sessions">عدد الجلسات</Label>
                  <Input
                    id="plan-sessions"
                    type="number"
                    value={form.sessionsTotal}
                    onChange={(event) =>
                      dialog.onChange('sessionsTotal', event.target.value)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="plan-start">تاريخ البداية</Label>
                  <Input
                    id="plan-start"
                    type="date"
                    value={form.startDate}
                    onChange={(event) =>
                      dialog.onChange('startDate', event.target.value)
                    }
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="primary" className="rounded-full px-4" onClick={dialog.onSubmit}>
                حفظ الخطة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {patients.treatmentPlans.items.map((plan) => (
          <Card key={plan.id} className="p-4 gap-y-3 border-border-default/70 bg-background-base">
            <div className="flex items-start gap-2">
              <div className="flex flex-col gap-y-0.5">
                <p className="text-sm font-semibold text-text-primary">{plan.title}</p>
                <p className="text-xs text-text-secondary">
                  {plan.startDate}
                  {plan.endDate && ` - ${plan.endDate}`}
                </p>
              </div>
              <span
                className={cn(
                  'ms-auto rounded-full px-3 py-1 text-xs',
                  plan.statusBadgeClass
                )}
              >
                {plan.statusLabel}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Progress value={plan.progress} className="flex-1" />
              <p className="text-sm font-semibold text-text-primary">{plan.progressLabel}</p>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-y-0.5">
                <p className="text-xs text-text-secondary">الجلسات</p>
                <p className="text-sm font-semibold text-text-primary">{plan.sessionsLabel}</p>
              </div>
              <div className="flex flex-col gap-y-0.5">
                <p className="text-xs text-text-secondary">الرصيد</p>
                <p className="text-sm font-semibold text-text-primary">{plan.balanceLabel}</p>
              </div>
              <div className="flex flex-col gap-y-0.5 text-right">
                <p className="text-xs text-text-secondary">الخطوة القادمة</p>
                <p className="text-sm text-text-primary">{plan.nextStep}</p>
              </div>
            </div>
          </Card>
        ))}
        {!patients.treatmentPlans.items.length && (
          <Card className="p-4">
            <p className="text-sm text-text-secondary">لا توجد خطط علاجية بعد.</p>
          </Card>
        )}
      </div>
    </div>
  );
}

