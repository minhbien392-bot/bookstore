const catalogService = require('../services/catalogService');

const getAll = (model) => async (req, res) => {
  const items = await catalogService.listCatalogItems(model);
  return res.json(items);
};

const getById = (model) => async (req, res) => {
  const item = await catalogService.getCatalogItemById(model, req.params.id);
  return res.json(item);
};

const create = (model) => async (req, res) => {
  const item = await catalogService.createCatalogItem(model, req.body);
  return res.status(201).json(item);
};

const update = (model) => async (req, res) => {
  const item = await catalogService.updateCatalogItem(model, req.params.id, req.body);
  return res.json(item);
};

const remove = (model) => async (req, res) => {
  const result = await catalogService.deleteCatalogItem(model, req.params.id);
  return res.json(result);
};

module.exports = { getAll, getById, create, update, remove };
