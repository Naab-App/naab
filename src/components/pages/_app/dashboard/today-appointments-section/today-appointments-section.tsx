import { Appointment } from './appointment';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function TodayAppointmentsSection() {
  return (
    <Card className="p-5 gap-y-4">
      <CardHeader>
        <CardTitle className="flex flex-col gap-y-0.5">
          <p className="text-text-primary text-base font-semibold">
            المواعيد القادمة
          </p>
          <p className="text-text-tertiary text-sm font-normal">
            مواعيد المرضى القادمة لعيادتك
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-2 max-h-64 overflow-y-scroll hide-scrollbar">
        <Appointment />
        <Appointment />
        <Appointment />
        <Appointment />
      </CardContent>
    </Card>
  );
}
