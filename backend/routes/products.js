// routes/products.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');
const db = require('../db');
const { requireAdmin } = require('../auth');

const router = express.Router();

// --- image upload config -------------------------------------------------
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  }
});

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed'));
    }
    cb(null, true);
  }
});

// --- routes ----------------------------------------------------------------

// GET /api/products?category=&search=
router.get('/', (req, res) => {
  const { category, search } = req.query;
  let products = db.get('products').value();

  if (category && category !== 'All') {
    products = products.filter(p => p.category === category);
  }
  if (search) {
    const q = search.toLowerCase();
    products = products.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    );
  }
  // newest first
  products = [...products].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  res.json(products);
});

// GET /api/products/categories  (list distinct categories for the filter bar)
router.get('/categories', (req, res) => {
  const products = db.get('products').value();
  const categories = [...new Set(products.map(p => p.category))].filter(Boolean);
  res.json(categories);
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const product = db.get('products').find({ id: req.params.id }).value();
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

// POST /api/products  (admin only) - multipart/form-data with an "image" field
router.post('/', requireAdmin, (req, res) => {
  upload.single('image')(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });

    const { name, description, price, category, stock } = req.body;
    const numericPrice = Number(price);
    const numericStock = stock === '' || stock === undefined ? 0 : Number(stock);
    if (!name || !category || !Number.isFinite(numericPrice) || numericPrice < 0 ||
        !Number.isInteger(numericStock) || numericStock < 0) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res
        .status(400)
        .json({ error: 'name, category, price and a non-negative integer stock are required' });
    }

    const product = {
      id: randomUUID(),
      name: name.trim(),
      description: (description || '').trim(),
      price: numericPrice,
      category: category.trim(),
      stock: numericStock,
      image: req.file ? `/uploads/${req.file.filename}` : null,
      createdAt: new Date().toISOString()
    };

    db.get('products').push(product).write();
    res.status(201).json(product);
  });
});

// DELETE /api/products/:id  (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  const product = db.get('products').find({ id: req.params.id }).value();
  if (!product) return res.status(404).json({ error: 'Product not found' });

  // remove the image file from disk if it exists
  if (product.image) {
    const filePath = path.join(__dirname, '..', product.image);
    fs.unlink(filePath, () => {}); // best-effort, ignore errors
  }

  db.get('products').remove({ id: req.params.id }).write();
  res.json({ success: true });
});

module.exports = router;
