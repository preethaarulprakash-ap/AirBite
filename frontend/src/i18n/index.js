import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ta from './locales/ta.json';
import hi from './locales/hi.json';

const savedLang = localStorage.getItem('airbite_language') || 'en';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ta: { translation: ta },
    hi: { translation: hi },
  },
  lng: ['en', 'ta', 'hi'].includes(savedLang) ? savedLang : 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export function changeAppLanguage(lang) {
  if (!['en', 'ta', 'hi'].includes(lang)) return;
  localStorage.setItem('airbite_language', lang);
  i18n.changeLanguage(lang);
}

export default i18n;
