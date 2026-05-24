import { useTranslation } from 'react-i18next';

export function useClinicNameInput() {
  const { t } = useTranslation();

  return {
    label: t('createClinic.form.label'),
    placeholder: t('createClinic.form.placeholder')
  };
}
