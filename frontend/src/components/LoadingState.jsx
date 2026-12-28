import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function LoadingState({ message }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center py-20 text-navy-600">
      <Loader2 className="h-7 w-7 animate-spin text-navy-900" />
      <p className="mt-3 text-sm font-medium">{message || t('common.loading')}</p>
    </div>
  );
}
