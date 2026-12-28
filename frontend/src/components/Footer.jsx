import { Link } from 'react-router-dom';
import { Plane } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-navy-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-md">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold-400/40 bg-white text-navy-900">
                <Plane className="h-4 w-4 -rotate-45" />
              </div>
              <span className="font-display text-lg font-bold tracking-wider text-white">
                {t('brand.name')}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-gold-400">{t('brand.tagline')}</p>
            <p className="mt-2 text-sm text-navy-300">{t('footer.desc')}</p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm font-medium">
            <Link to="/solo-bite" className="hover:text-white">
              {t('nav.soloBite')}
            </Link>
            <Link to="/meal-mate" className="hover:text-white">
              {t('nav.mealMate')}
            </Link>
            <Link to="/login" className="hover:text-white">
              {t('nav.login')}
            </Link>
            <Link to="/owner/register" className="hover:text-white">
              {t('nav.partnerPortal')}
            </Link>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-navy-400 sm:flex-row sm:items-center">
          <p>{t('footer.rights')}</p>
          <p>{t('footer.rolesNote')}</p>
        </div>
      </div>
    </footer>
  );
}
