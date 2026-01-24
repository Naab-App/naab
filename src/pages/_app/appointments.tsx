import { useTranslation } from 'react-i18next';

import { PageLayout } from '@/components/common/page-layout';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';

export function AppointmentsPage() {
  const translation = useTranslation();

  return (
    <PageLayout>
      <div className="flex flex-col gap-y-4 p-4 md:p-6 w-full">
        <Card className="gap-3">
          <CardHeader className="gap-1">
            <CardTitle className="text-lg">
              {translation.t('commandPalette.items.appointments')}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>
    </PageLayout>
  );
}


