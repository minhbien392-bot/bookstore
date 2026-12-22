const authService = require('../services/authService');

const register = async (req, res) => {
  const result = await authService.registerUser(req.body);
  return res.status(201).json(result);
};

const login = async (req, res) => {
  const result = await authService.loginUser(req.body);
  return res.json(result);
};

const getMe = async (req, res) => {
  const user = await authService.getCurrentUser(req.user.userId);
  return res.json(user);
};

module.exports = { register, login, getMe };
