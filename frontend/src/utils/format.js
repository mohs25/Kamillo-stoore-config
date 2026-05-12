import i18n from './i18n';

export const money = (value, currency = 'DZD') => {
  const amount = Number(value || 0);
  const locale = i18n.language === 'ar' ? 'ar-DZ' : 'en-DZ';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2
  }).format(amount);
};

export const dateTime = (value) => {
  if (!value) return '-';
  const locale = i18n.language === 'ar' ? 'ar-DZ' : 'en-DZ';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value.replace(' ', 'T')));
};

export const compactDate = (value) => {
  if (!value) return '-';
  const locale = i18n.language === 'ar' ? 'ar-DZ' : 'en-DZ';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(value.replace(' ', 'T')));
};

export const priceField = (pricingType) => ({
  retail: 'retail_price',
  half_wholesale: 'half_wholesale_price',
  wholesale: 'wholesale_price'
}[pricingType] || 'retail_price');
