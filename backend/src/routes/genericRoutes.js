const express = require('express');
const { getAll, getById, create, update, remove } = require('../controllers/genericController');
const { authMiddleware, adminMiddleware } = require('../middlewares/auth');

const setupRoutes = (model, { protectRead = false } = {}) => {
  // Khởi tạo router mới cho từng resource để tránh dùng chung một router singleton
  const router = express.Router();
  const readMiddlewares = protectRead ? [authMiddleware, adminMiddleware] : [];

  router.get('/', ...readMiddlewares, getAll(model));
  router.get('/:id', ...readMiddlewares, getById(model));
  router.post('/', authMiddleware, adminMiddleware, create(model));
  router.put('/:id', authMiddleware, adminMiddleware, update(model));
  router.delete('/:id', authMiddleware, adminMiddleware, remove(model));
  return router;
};

module.exports = setupRoutes;
