const orderService = require('../services/orderService');
const { pickField } = require('../services/validation');

const previewVoucher = async (req, res) => {
  const result = await orderService.previewVoucher(req.body);
  return res.json(result);
};

const createOrder = async (req, res) => {
  const order = await orderService.createOrder(req.user.userId, req.body);
  return res.status(201).json(order);
};

const getMyOrders = async (req, res) => {
  const result = await orderService.listOrders({
    userId: req.user.userId,
    status: req.query.status,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

const getAllOrders = async (req, res) => {
  const result = await orderService.listOrders({
    userId: req.query.userId ?? null,
    status: req.query.status,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(result);
};

const getOrderById = async (req, res) => {
  const order = await orderService.getOrderById(req.params.id, req.user);
  return res.json(order);
};

const cancelOrder = async (req, res) => {
  const order = await orderService.transitionOrderStatus(req.params.id, 'CANCELLED', {
    actorUser: req.user,
    customerCancelOnly: true,
  });
  return res.json(order);
};

const updateOrderStatus = async (req, res) => {
  const nextStatus = pickField(req.body, 'Status', 'status');
  const order = await orderService.transitionOrderStatus(req.params.id, nextStatus);
  return res.json(order);
};

module.exports = {
  previewVoucher,
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
};
