const bookService = require('../services/bookService');

const getBooks = async (req, res) => {
  const result = await bookService.listBooks(req.query);
  return res.json(result);
};

const getBookById = async (req, res) => {
  const book = await bookService.getBookDetail(req.params.id);
  return res.json(book);
};

const createBook = async (req, res) => {
  const book = await bookService.createBook(req.body);
  return res.status(201).json(book);
};

const updateBook = async (req, res) => {
  const book = await bookService.updateBook(req.params.id, req.body);
  return res.json(book);
};

const deleteBook = async (req, res) => {
  const result = await bookService.deleteBook(req.params.id);
  return res.json(result);
};

module.exports = { getBooks, getBookById, createBook, updateBook, deleteBook };
