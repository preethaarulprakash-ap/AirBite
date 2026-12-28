import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

const LANGUAGES = [
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'ta', label: 'தமிழ்', full: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी', full: 'हिन्दी' },
];

export default function LanguageSelector({ dark = false }) {
  const { i18n } = useTranslation();
  const { setLanguage } = useAuth();
  const current = i18n.language || 'en';

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium ${
        dark
          ? 'border-white/20 bg-white/10 text-white'
          : 'border-navy-200 bg-navy-50 text-navy-800'
      }`}
    >
      <Globe className="h-3.5 w-3.5 opacity-80" />
      <select
        aria-label="Language"
        value={current}
        onChange={(e) => setLanguage(e.target.value)}
        className={`cursor-pointer bg-transparent pr-1 font-semibold focus:outline-none ${
          dark ? 'text-white [&>option]:text-navy-900' : 'text-navy-900'
        }`}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.full}
          </option>
        ))}
      </select>
    </div>
  );
}
