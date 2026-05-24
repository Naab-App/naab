import { useTranslation } from 'react-i18next';
import notFoundStamp from '@/assets/core/not-found/404stamp.webp';

export function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background-base px-4">
      <div className="flex max-w-lg flex-col items-center gap-6 text-center">
        <img src={notFoundStamp} alt="" className="h-auto w-full select-none" />
        <h1 className="text-2xl font-semibold text-text-primary sm:text-3xl">
          {t('errors.notFoundPage.title')}
        </h1>
        <p className="text-sm font-medium text-text-secondary">
          {t('errors.notFoundPage.description')}
        </p>
      </div>
    </div>
  );
}
