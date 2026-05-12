import db from '../../database/connection.js';
import YalidineProvider from './YalidineProvider.js';
import NordOuestProvider from './NordOuestProvider.js';
import ZRExpressProvider from './ZRExpressProvider.js';
import EMSProvider from './EMSProvider.js';

const providerClasses = {
  yalidine: YalidineProvider,
  nord_et_ouest: NordOuestProvider,
  zr_express: ZRExpressProvider,
  ems: EMSProvider
};

const instances = {};

export const getProvider = (companyNameOrId) => {
  const company = typeof companyNameOrId === 'number'
    ? db.prepare('SELECT * FROM delivery_companies WHERE id = ?').get(companyNameOrId)
    : db.prepare('SELECT * FROM delivery_companies WHERE name = ?').get(companyNameOrId);
  if (!company || !company.provider_type) return null;

  const key = `${company.id}`;
  if (instances[key]) return instances[key];

  const ProviderClass = providerClasses[company.provider_type];
  if (!ProviderClass) return null;

  instances[key] = new ProviderClass(company);
  return instances[key];
};

export const getActiveProviders = () => {
  return db.prepare('SELECT * FROM delivery_companies WHERE is_active = 1 AND provider_type IS NOT NULL').all();
};

export const hasProvider = (companyNameOrId) => {
  return getProvider(companyNameOrId) !== null;
};
