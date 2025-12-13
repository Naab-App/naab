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

interface BillingSectionProps {
  patients: PatientsHook;
}

interface BillingSectionComponentProps {
  props: BillingSectionProps;
}

export function BillingSection(props: BillingSectionComponentProps) {
  const patients = props.props.patients;
  const dialog = patients.billing.dialog;
  const form = dialog.form;
  return (
    <div className="flex flex-col gap-y-3">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-y-1">
          <p className="text-base font-semibold text-text-primary">الفواتير والدفعات</p>
          <p className="text-xs text-text-secondary">
            الرصيد: {patients.billing.outstanding} · المدفوع: {patients.billing.paid}
          </p>
        </div>
        <Dialog open={dialog.open} onOpenChange={dialog.setOpen}>
          <DialogTrigger asChild>
            <Button variant="primary" className="rounded-full h-10 px-4">
              تسجيل دفعة
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>دفعة جديدة</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="payment-amount">المبلغ</Label>
                <Input
                  id="payment-amount"
                  type="number"
                  value={form.amount}
                  onChange={(event) =>
                    dialog.onChange('amount', event.target.value)
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="payment-method">طريقة الدفع</Label>
                <Input
                  id="payment-method"
                  value={form.method}
                  onChange={(event) =>
                    dialog.onChange('method', event.target.value)
                  }
                  placeholder="بطاقة، تحويل بنكي..."
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="payment-reference">المرجع</Label>
                <Input
                  id="payment-reference"
                  value={form.reference}
                  onChange={(event) =>
                    dialog.onChange('reference', event.target.value)
                  }
                  placeholder="رقم العملية"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="primary" className="rounded-full px-4" onClick={dialog.onSubmit}>
                حفظ الدفعة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <Card className="p-4 gap-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-text-primary">الفواتير</p>
            <span className="text-xs text-text-secondary">
              {patients.billing.invoices.length} فاتورة
            </span>
          </div>
          <div className="flex flex-col gap-y-2 max-h-96 overflow-y-auto hide-scrollbar">
            {patients.billing.invoices.map((invoice) => (
              <div
                key={invoice.id}
                className="grid grid-cols-6 items-center gap-2 rounded-lg border border-border-default/70 bg-background-base px-3 py-3"
              >
                <div className="col-span-2 flex flex-col gap-y-0.5">
                  <p className="text-sm font-semibold text-text-primary">{invoice.service}</p>
                  <p className="text-xs text-text-secondary">{invoice.id}</p>
                </div>
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-xs text-text-secondary">الإصدار</p>
                  <p className="text-sm text-text-primary">{invoice.issuedLabel}</p>
                </div>
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-xs text-text-secondary">الاستحقاق</p>
                  <p className="text-sm text-text-primary">{invoice.dueLabel}</p>
                </div>
                <div className="flex flex-col gap-y-0.5 text-right">
                  <p className="text-xs text-text-secondary">الرصيد</p>
                  <p className="text-sm font-semibold text-text-primary">
                    {invoice.balanceLabel}
                  </p>
                  <p className="text-xs text-text-secondary">{invoice.amountLabel}</p>
                </div>
                <span
                  className={cn(
                    'ms-auto rounded-full px-3 py-1 text-xs',
                    invoice.statusBadgeClass
                  )}
                >
                  {invoice.statusLabel}
                </span>
              </div>
            ))}
            {!patients.billing.invoices.length && (
              <p className="text-xs text-text-secondary">لا توجد فواتير حالياً.</p>
            )}
          </div>
        </Card>
        <Card className="p-4 gap-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-text-primary">آخر الدفعات</p>
            <span className="text-xs text-text-secondary">
              {patients.billing.payments.length} دفعة
            </span>
          </div>
          <div className="flex flex-col gap-y-2 max-h-96 overflow-y-auto hide-scrollbar">
            {patients.billing.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center gap-3 rounded-lg border border-border-default/70 bg-background-base px-3 py-3"
              >
                <div className="flex flex-col gap-y-0.5">
                  <p className="text-sm font-semibold text-text-primary">{payment.amountLabel}</p>
                  <p className="text-xs text-text-secondary">{payment.method}</p>
                </div>
                <div className="ms-auto flex flex-col items-end gap-y-0.5">
                  <p className="text-xs text-text-secondary">{payment.dateLabel}</p>
                  <p className="text-xs text-text-secondary">{payment.reference}</p>
                </div>
              </div>
            ))}
            {!patients.billing.payments.length && (
              <p className="text-xs text-text-secondary">لم يتم تسجيل دفعات بعد.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

