import { PageLayout } from '@/components/common/page-layout';
import { StockFormPage } from '@/components/pages/_app/stock';

export function StockNewPage() {
  return (
    <PageLayout>
      <StockFormPage mode="create" />
    </PageLayout>
  );
}
