import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';

export const listCompanies = () => {
  return db.prepare('SELECT id, name, is_active, provider_type FROM delivery_companies ORDER BY name ASC').all();
};

export const getCompany = (id) => {
  const company = db.prepare('SELECT * FROM delivery_companies WHERE id = ?').get(id);
  if (!company) throw new ApiError(404, 'Delivery company not found');
  return company;
};

export const updateCompanyConfig = (id, payload) => {
  const company = getCompany(id);
  const currentConfig = company.api_config ? JSON.parse(company.api_config) : {};
  const mergedConfig = { ...currentConfig };

  if (payload.api_key !== undefined) mergedConfig.api_key = payload.api_key;
  if (payload.api_url !== undefined) mergedConfig.api_url = payload.api_url;
  if (payload.username !== undefined) mergedConfig.username = payload.username;
  if (payload.password !== undefined) mergedConfig.password = payload.password;

  db.prepare(`
    UPDATE delivery_companies SET api_config = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(JSON.stringify(mergedConfig), id);

  return getCompany(id);
};
