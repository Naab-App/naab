import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import notFoundStamp from '@/assets/core/not-found/404stamp.webp';

export function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background-base px-4">
      <div className="mx-auto flex max-w-[500px] flex-col items-center gap-6 text-center">
        <motion.img
          src={notFoundStamp}
          alt=""
          draggable={false}
          decoding="async"
          className="mx-auto h-auto w-full max-w-[500px] select-none [-webkit-user-drag:none]"
          initial={{ rotate: -12 }}
          animate={{ rotate: 0 }}
          transition={{
            type: 'spring',
            stiffness: 180,
            damping: 10,
            mass: 0.9
          }}
        />
        <div className="flex flex-col gap-4">
          <h1 className="text-[28px] font-semibold leading-[110%] tracking-[-0.56px] text-text-primary sm:text-[32px]">
            {t('errors.notFoundPage.title')}
          </h1>
          <p className="text-[15px] font-medium leading-[140%] tracking-[-0.15px] text-text-secondary">
            {t('errors.notFoundPage.description')}
          </p>
        </div>
      </div>
    </div>
  );
}
