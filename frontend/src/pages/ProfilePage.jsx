import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

const DIETARY_KEYS = [
  { key: 'no_dairy', labelKey: 'profile.noDairy' },
  { key: 'vegan', labelKey: 'profile.vegan' },
  { key: 'gluten_free', labelKey: 'profile.glutenFree' },
  { key: 'high_protein', labelKey: 'profile.highProtein' },
];

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    preferred_language: user?.preferred_language || 'en',
    airport: user?.airport || 'MAA - Chennai International Airport',
    terminal: user?.terminal || 'T1',
    gate: user?.gate || '',
    boarding_time: user?.boarding_time || '',
    budget: user?.budget || 350,
    veg_preference: user?.veg_preference || 'all',
    dietary_requirements: user?.dietary_requirements || [],
  });
  const [saved, setSaved] = useState(false);

  const toggleDietary = (key) => {
    setForm((prev) => ({
      ...prev,
      dietary_requirements: prev.dietary_requirements.includes(key)
        ? prev.dietary_requirements.filter((k) => k !== key)
        : [...prev.dietary_requirements, key],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved(false);
    await updateProfile({ ...form, budget: Number(form.budget) || 350 });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-navy-900">{t('profile.title')}</h1>
      <p className="mt-1.5 text-sm text-navy-600">{t('profile.subtitle')}</p>

      <form onSubmit={handleSave} className="card-luxury mt-8 space-y-5 p-8">
        {saved && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {t('common.saved')}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-luxury">{t('auth.fullName')}</label>
            <input
              type="text"
              className="input-luxury"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label-luxury">{t('auth.language')}</label>
            <select
              className="input-luxury"
              value={form.preferred_language}
              onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
            >
              <option value="en">English</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-luxury">{t('auth.airport')}</label>
            <input
              type="text"
              className="input-luxury"
              value={form.airport}
              onChange={(e) => setForm({ ...form, airport: e.target.value })}
            />
          </div>
          <div>
            <label className="label-luxury">{t('auth.terminal')}</label>
            <input
              type="text"
              className="input-luxury"
              value={form.terminal}
              onChange={(e) => setForm({ ...form, terminal: e.target.value })}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-luxury">{t('auth.gate')}</label>
            <input
              type="text"
              className="input-luxury"
              value={form.gate}
              onChange={(e) => setForm({ ...form, gate: e.target.value })}
            />
          </div>
          <div>
            <label className="label-luxury">{t('auth.budget')}</label>
            <input
              type="number"
              min={50}
              className="input-luxury"
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
            />
          </div>
          <div>
            <label className="label-luxury">{t('auth.vegPref')}</label>
            <select
              className="input-luxury"
              value={form.veg_preference}
              onChange={(e) => setForm({ ...form, veg_preference: e.target.value })}
            >
              <option value="all">{t('common.all')}</option>
              <option value="veg">{t('common.veg')}</option>
              <option value="non_veg">{t('common.nonVeg')}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label-luxury">{t('profile.dietary')}</label>
          <div className="flex flex-wrap gap-2">
            {DIETARY_KEYS.map((d) => {
              const active = form.dietary_requirements.includes(d.key);
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => toggleDietary(d.key)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-navy-900 bg-navy-900 text-white'
                      : 'border-navy-200 bg-white text-navy-700 hover:border-navy-500'
                  }`}
                >
                  {t(d.labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        <button type="submit" className="btn-primary w-full py-3">
          {t('common.save')}
        </button>
      </form>
    </div>
  );
}
