// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const { login } = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map(origin => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);
app.use(cors({
  origin: allowedOrigins.length === 0
    ? true
    : (origin, callback) => {
        const normalizedOrigin = origin ? origin.replace(/\/$/, '') : origin;
        callback(null, !origin || allowedOrigins.includes(normalizedOrigin));
      }
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// static files: the storefront/admin frontend + uploaded product images
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API routes
app.post('/api/admin/login', login);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// fallback 404 for unknown API routes
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(PORT, () => {
  console.log(`Art Fits server running at http://localhost:${PORT}`);
});
