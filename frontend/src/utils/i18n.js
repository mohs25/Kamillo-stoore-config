import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en/common.json';
import ar from '../locales/ar/common.json';

export const languages = {
  en: {
    dir: 'ltr',
    nativeName: 'English',
    labelKey: 'language.english'
  },
  ar: {
    dir: 'rtl',
    nativeName: 'العربية',
    labelKey: 'language.arabic'
  }
};

const savedLanguage = localStorage.getItem('erp_language');
const initialLanguage = languages[savedLanguage] ? savedLanguage : 'en';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { common: en },
      ar: { common: ar }
    },
    lng: initialLanguage,
    fallbackLng: 'en',
    defaultNS: 'common',
    interpolation: {
      escapeValue: false
    }
  });

export const languageDirection = (language) => languages[language]?.dir || 'ltr';

export default i18n;
