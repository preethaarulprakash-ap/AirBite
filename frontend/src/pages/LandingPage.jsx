import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Compass,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  Utensils,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import RestaurantCard from '../components/RestaurantCard';

export default function LandingPage() {
  const { t } = useTranslation();
  const { restaurants, liveConnected } = useData();
  const { isPassenger, isOwner } = useAuth();

  const features = [
    { icon: Clock, title: t('landing.f1Title'), desc: t('landing.f1Desc') },
    { icon: Utensils, title: t('landing.f2Title'), desc: t('landing.f2Desc') },
    { icon: Users, title: t('landing.f3Title'), desc: t('landing.f3Desc') },
    { icon: Sparkles, title: t('landing.f4Title'), desc: t('landing.f4Desc') },
  ];

  return (
    <div className="bg-white">
      {/* Luxurious Navy Hero */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-900/95 to-navy-900/75" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold-400 backdrop-blur-sm">
              <Compass className="h-3.5 w-3.5" />
              {t('landing.eyebrow')}
            </div>

            <h1 className="font-display text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
              {t('landing.heroTitle')}
            </h1>

            <p className="mt-5 text-base leading-relaxed text-navy-100 sm:text-lg">
              {t('landing.heroSubtitle')}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={isPassenger ? '/home' : isOwner ? '/owner' : '/solo-bite'}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-navy-900 shadow-lg transition hover:bg-navy-100"
              >
                {t('landing.ctaPassenger')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!isOwner && (
                <Link
                  to="/meal-mate"
                  className="inline-flex items-center gap-2 rounded-lg border border-gold-400 bg-gold-500 px-6 py-3 text-sm font-bold text-navy-950 shadow-lg transition hover:bg-gold-400"
                >
                  <Users className="h-4 w-4" />
                  {t('passengerHome.mealCardBtn')}
                </Link>
              )}
              {!isPassenger && !isOwner && (
                <Link to="/register" className="btn-outline-white px-5 py-3">
                  {t('landing.ctaRegister')}
                </Link>
              )}
              <Link
                to={isOwner ? '/owner' : '/owner/register'}
                className="inline-flex items-center gap-2 text-sm font-semibold text-gold-400 transition hover:text-gold-300"
              >
                <Store className="h-4 w-4" />
                {t('landing.ctaOwner')}
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-white/15 pt-6 text-xs text-navy-200">
              <span className="inline-flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${liveConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                {t('common.liveSync')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold-400" />
                {t('brand.tagline')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="border-b border-navy-100 bg-navy-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-xl">
            <h2 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
              {t('landing.featuresTitle')}
            </h2>
            <div className="mt-2 h-1 w-14 rounded-full bg-gold-500" />
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="card-luxury p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white">
                    <Icon className="h-5 w-5 text-gold-400" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-navy-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-navy-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Restaurants */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
                {t('landing.featuredTitle')}
              </h2>
              <p className="mt-1.5 text-sm text-navy-600">{t('landing.featuredSubtitle')}</p>
            </div>
            <Link to="/solo-bite" className="btn-secondary shrink-0">
              {t('landing.viewAll')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.slice(0, 6).map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
        </div>
      </section>

      {/* Partner CTA */}
      <section className="border-t border-navy-100 bg-navy-900 py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {t('landing.partnerTitle')}
            </h2>
            <p className="mt-2 text-sm text-navy-200">{t('landing.partnerSubtitle')}</p>
          </div>
          <Link
            to="/owner/register"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-bold text-navy-900 shadow transition hover:bg-navy-100"
          >
            <Store className="h-4 w-4" />
            {t('nav.partnerPortal')}
          </Link>
        </div>
      </section>
    </div>
  );
}
