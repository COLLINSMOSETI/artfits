// db.js
// A small, file-based database for Art Fits.
// It behaves like a simple document database: data lives in data/db.json
// and is safe to swap out later for MySQL/Postgres/MongoDB if the store grows.

const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const adapter = new FileSync(path.join(dataDir, 'db.json'));
const db = low(adapter);

// Seed default structure + a few starter products so the storefront
// isn't empty on first run.
db.defaults({
  products: [
    {
      id: 'seed-1',
      name: 'Denim Jacket',
      description: 'Classic blue denim jacket, unisex fit.',
      price: 3500,
      category: "Men's Wear",
      stock: 12,
      image: null,
      createdAt: new Date().toISOString()
    },
    {
      id: 'seed-2',
      name: 'Ankara Wrap Dress',
      description: 'Bold print wrap dress, true to size.',
      price: 4200,
      category: "Women's Wear",
      stock: 8,
      image: null,
      createdAt: new Date().toISOString()
    },
    {
      id: 'seed-3',
      name: 'Canvas Sneakers',
      description: 'Everyday canvas sneakers, cushioned sole.',
      price: 2800,
      category: 'Shoes',
      stock: 20,
      image: null,
      createdAt: new Date().toISOString()
    }
  ],
  orders: []
}).write();

module.exports = db;
