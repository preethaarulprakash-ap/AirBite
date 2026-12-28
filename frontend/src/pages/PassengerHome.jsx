import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Sparkles, Users, Utensils, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

export default function PassengerHome() {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Executive Navy Boarding Summary Banner */}
      <div className="overflow-hidden rounded-2xl bg-navy-900 p-8 text-white shadow-luxury-lg">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">
              {t('brand.tagline')}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
              {t('passengerHome.greeting')}, {user?.name?.split(' ')[0]}
            </h1>
            <p className="mt-2 text-sm text-navy-200">{t('passengerHome.subtitle')}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-navy-200">
                <MapPin className="h-3.5 w-3.5 text-gold-400" />
                {t('auth.terminal')}
              </div>
              <p className="mt-1 text-base font-bold">{user?.terminal || 'T1'}</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-navy-200">
                <Clock className="h-3.5 w-3.5 text-gold-400" />
                {t('passengerHome.gateLabel')}
              </div>
              <p className="mt-1 text-base font-bold">{user?.gate || '—'}</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-navy-200">
                <Wallet className="h-3.5 w-3.5 text-gold-400" />
                {t('passengerHome.budgetLabel')}
              </div>
              <p className="mt-1 text-base font-bold">₹{user?.budget || 350}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Choice: Solo Bite vs Meal Mate */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Link
          to="/solo-bite"
          className="card-luxury group flex flex-col justify-between p-8 hover:border-navy-900"
        >
          <div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-white shadow-sm">
              <Utensils className="h-7 w-7 text-gold-400" />
            </div>
            <h2 className="mt-6 font-display text-2xl font-bold text-navy-900">
              {t('passengerHome.soloCardTitle')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-navy-600">
              {t('passengerHome.soloCardDesc')}
            </p>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-navy-900">
            {t('passengerHome.soloCardBtn')}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </div>
        </Link>

        <Link
          to="/meal-mate"
          className="card-luxury group relative flex flex-col justify-between overflow-hidden border-2 border-gold-400 bg-navy-900 p-8 text-white shadow-luxury-lg hover:bg-navy-800"
        >
          <span className="absolute right-5 top-5 rounded-full bg-gold-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy-950">
            Featured
          </span>
          <div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-500 text-navy-950 shadow-sm">
              <Users className="h-7 w-7" />
            </div>
            <h2 className="mt-6 font-display text-2xl font-bold text-white">
              {t('passengerHome.mealCardTitle')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-navy-100">
              {t('passengerHome.mealCardDesc')}
            </p>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-gold-400">
            {t('passengerHome.mealCardBtn')}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </div>
        </Link>
      </div>

      {/* Subtle AI Assistant Reminder */}
      <div className="mt-6 flex items-center gap-3 rounded-xl border border-navy-200 bg-white px-5 py-4 text-sm text-navy-700 shadow-sm">
        <Sparkles className="h-5 w-5 shrink-0 text-gold-500" />
        <span>{t('passengerHome.aiPromptHint')}</span>
      </div>
    </div>
  );
}
