import { CheckCircle2, Clock, Database, ShieldCheck, Store, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function AvailabilityBadge({ status }) {
  const { t } = useTranslation();
  if (status === 'available') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3 w-3" />
        {t('common.available')}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
      <XCircle className="h-3 w-3" />
      {t('common.soldOut')}
    </span>
  );
}

export function RestaurantStatusBadge({ status }) {
  const { t } = useTranslation();
  if (status === 'open') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        {t('common.open')}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
      <Store className="h-3 w-3" />
      {t('common.closed')}
    </span>
  );
}

export function SourceBadge({ source }) {
  const { t } = useTranslation();
  const map = {
    owner_update: {
      label: t('common.ownerUpdate'),
      icon: ShieldCheck,
      cls: 'border-navy-200 bg-navy-50 text-navy-800',
    },
    authorised_api: {
      label: t('common.authorisedApi'),
      icon: ShieldCheck,
      cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    },
    verified_data: {
      label: t('common.verifiedData'),
      icon: ShieldCheck,
      cls: 'border-blue-200 bg-blue-50 text-blue-800',
    },
    demo_data: {
      label: t('common.demoData'),
      icon: Database,
      cls: 'border-amber-200 bg-amber-50 text-amber-800',
    },
  };
  const cfg = map[source] || map.demo_data;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cfg.cls}`}>
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

export function RecentlyUpdatedBadge() {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-gold-400/50 bg-amber-50/70 px-2 py-0.5 text-[11px] font-medium text-amber-900">
      <Clock className="h-3 w-3" />
      {t('common.recentlyUpdated')}
    </span>
  );
}

export function VegBadge({ isVeg }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
        isVeg
          ? 'border-emerald-600 text-emerald-700 bg-emerald-50'
          : 'border-rose-600 text-rose-700 bg-rose-50'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-rose-600'}`} />
      {isVeg ? t('common.veg') : t('common.nonVeg')}
    </span>
  );
}
