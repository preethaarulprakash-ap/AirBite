import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail, Plane, Store, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const initialRole = location.state?.expectedRole === 'owner' ? 'owner' : 'passenger';
  const [role, setRole] = useState(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password, role);
      if (user.role === 'owner') {
        navigate('/owner');
      } else {
        navigate(location.state?.from && !location.state.from.startsWith('/owner') ? location.state.from : '/home');
      }
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (targetRole) => {
    setRole(targetRole);
    setError('');
    if (targetRole === 'passenger') {
      setEmail('passenger@airbite.demo');
      setPassword('passenger123');
    } else {
      setEmail('owner@airbite.demo');
      setPassword('owner123');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-navy-50 px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-luxury-lg">
        <div className="bg-navy-900 px-8 py-7 text-center text-white">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/50 bg-white text-navy-900">
            <Plane className="h-5 w-5 -rotate-45" />
          </div>
          <h1 className="font-display text-2xl font-bold">{t('auth.loginTitle')}</h1>
          <p className="mt-1 text-sm text-navy-200">{t('auth.loginSubtitle')}</p>
        </div>

        <div className="p-8">
          {/* Role Switcher — Strictly Passenger & Restaurant Owner ONLY */}
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-navy-50 p-1">
            <button
              type="button"
              onClick={() => {
                setRole('passenger');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                role === 'passenger'
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'text-navy-600 hover:text-navy-900'
              }`}
            >
              <User className="h-4 w-4" />
              {t('auth.passengerTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('owner');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                role === 'owner'
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'text-navy-600 hover:text-navy-900'
              }`}
            >
              <Store className="h-4 w-4" />
              {t('auth.ownerTab')}
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-luxury">{t('auth.email')}</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-navy-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-luxury pl-10"
                  placeholder="name@example.com"
                />
              </div>
            </div>
            <div>
              <label className="label-luxury">{t('auth.password')}</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-navy-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-luxury pl-10"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? t('common.loading') : t('auth.signInBtn')}
            </button>
          </form>

          {role === 'passenger' && (
            <p className="mt-4 rounded-lg bg-navy-50 px-3 py-2 text-center text-xs text-navy-600">
              {t('auth.aiLoginNotice')}
            </p>
          )}

          {/* Quick Demo Credentials Box */}
          <div className="mt-6 rounded-xl border border-navy-100 bg-navy-50/60 p-3.5">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-navy-500">
              {t('auth.demoHintTitle')}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemo('passenger')}
                className="rounded-md border border-navy-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy-800 hover:border-navy-900"
              >
                {t('auth.demoPassenger')}: passenger@airbite.demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo('owner')}
                className="rounded-md border border-navy-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy-800 hover:border-navy-900"
              >
                {t('auth.demoOwner')}: owner@airbite.demo
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-navy-600">
            {t('auth.noAccount')}{' '}
            <Link
              to={role === 'owner' ? '/owner/register' : '/register'}
              className="font-bold text-navy-900 underline"
            >
              {t('auth.createAccountBtn')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
