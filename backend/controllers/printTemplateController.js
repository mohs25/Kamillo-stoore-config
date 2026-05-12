import asyncHandler from '../utils/asyncHandler.js';
import * as printTemplateService from '../services/printTemplateService.js';

export const list = asyncHandler((_req, res) => res.json(printTemplateService.listTemplates()));
export const get = asyncHandler((req, res) => res.json(printTemplateService.getTemplate(Number(req.params.id))));
export const create = asyncHandler((req, res) => res.status(201).json(printTemplateService.createTemplate(req.body)));
export const update = asyncHandler((req, res) => res.json(printTemplateService.updateTemplate(Number(req.params.id), req.body)));
export const remove = asyncHandler((req, res) => res.json(printTemplateService.deleteTemplate(Number(req.params.id))));
export const setDefault = asyncHandler((req, res) => res.json(printTemplateService.setDefaultTemplate(Number(req.params.id))));
