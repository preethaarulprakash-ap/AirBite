import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Plane } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

const AIRPORTS = [
  'MAA - Chennai International Airport',
  'BLR - Kempegowda International Airport',
  'DEL - Indira Gandhi International Airport',
];

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const { registerPassenger } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    preferred_language: i18n.language || 'en',
    airport: AIRPORTS[0],
    terminal: 'T1',
    gate: '',
    boarding_time: '',
    budget: 350,
    veg_preference: 'all',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await registerPassenger({
        ...form,
        budget: Number(form.budget) || 350,
      });
      navigate('/home');
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-navy-50 px-4 py-12">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-luxury-lg">
        <div className="bg-navy-900 px-8 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-400/50 bg-white text-navy-900">
              <Plane className="h-5 w-5 -rotate-45" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold">{t('auth.registerPassengerTitle')}</h1>
              <p className="text-xs text-navy-200">{t('auth.registerPassengerSubtitle')}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-8">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-luxury">{t('auth.fullName')}</label>
              <input
                type="text"
                required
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
              <label className="label-luxury">{t('auth.email')}</label>
              <input
                type="email"
                required
                className="input-luxury"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label-luxury">{t('auth.password')}</label>
              <input
                type="password"
                minLength={6}
                required
                className="input-luxury"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-luxury">{t('auth.airport')}</label>
              <select
                className="input-luxury"
                value={form.airport}
                onChange={(e) => setForm({ ...form, airport: e.target.value })}
              >
                {AIRPORTS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-luxury">{t('auth.terminal')}</label>
              <select
                className="input-luxury"
                value={form.terminal}
                onChange={(e) => setForm({ ...form, terminal: e.target.value })}
              >
                <option value="T1">T1</option>
                <option value="T2">T2</option>
                <option value="T3">T3</option>
                <option value="T4">T4</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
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
            <div>
              <label className="label-luxury">{t('auth.gate')}</label>
              <input
                type="text"
                className="input-luxury"
                placeholder="G12"
                value={form.gate}
                onChange={(e) => setForm({ ...form, gate: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? t('common.loading') : t('auth.createAccountBtn')}
          </button>

          <p className="text-center text-sm text-navy-600">
            {t('auth.hasAccount')}{' '}
            <Link to="/login" className="font-bold text-navy-900 underline">
              {t('auth.signInBtn')}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
