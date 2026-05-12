import db from '../database/connection.js';
import ApiError from '../utils/ApiError.js';

export const listTemplates = () => {
  return db.prepare('SELECT * FROM print_templates ORDER BY is_default DESC, name ASC').all();
};

export const getTemplate = (id) => {
  const template = db.prepare('SELECT * FROM print_templates WHERE id = ?').get(id);
  if (!template) throw new ApiError(404, 'Template not found');
  return template;
};

export const createTemplate = (payload) => {
  const result = db.prepare(`
    INSERT INTO print_templates (name, paper_size, show_logo, show_phone, show_notes, header_text, footer_text, is_default)
    VALUES (@name, @paper_size, @show_logo, @show_phone, @show_notes, @header_text, @footer_text, @is_default)
  `).run({
    name: payload.name,
    paper_size: payload.paper_size || 'a4',
    show_logo: payload.show_logo ?? 1,
    show_phone: payload.show_phone ?? 1,
    show_notes: payload.show_notes ?? 1,
    header_text: payload.header_text || null,
    footer_text: payload.footer_text || null,
    is_default: payload.is_default ? 1 : 0
  });
  return getTemplate(result.lastInsertRowid);
};

export const updateTemplate = (id, payload) => {
  getTemplate(id);
  const fields = [];
  const params = { id };
  const allowed = ['name', 'paper_size', 'show_logo', 'show_phone', 'show_notes', 'header_text', 'footer_text', 'is_default'];
  for (const key of allowed) {
    if (payload[key] !== undefined) {
      fields.push(`${key} = @${key}`);
      params[key] = payload[key] === '' ? null : payload[key];
    }
  }
  if (!fields.length) return getTemplate(id);
  db.prepare(`
    UPDATE print_templates SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = @id
  `).run(params);
  return getTemplate(id);
};

export const deleteTemplate = (id) => {
  const template = getTemplate(id);
  if (template.is_default) throw new ApiError(409, 'Cannot delete the default template');
  db.prepare('DELETE FROM print_templates WHERE id = ?').run(id);
  return { id };
};

export const setDefaultTemplate = (id) => {
  getTemplate(id);
  db.transaction(() => {
    db.prepare('UPDATE print_templates SET is_default = 0').run();
    db.prepare('UPDATE print_templates SET is_default = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
  })();
  return getTemplate(id);
};
