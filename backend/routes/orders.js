// routes/orders.js
const express = require('express');
const { randomUUID } = require('crypto');
const db = require('../db');
const { requireAdmin } = require('../auth');

const router = express.Router();

// POST /api/orders - customer checkout (no payment gateway wired up yet)
router.post('/', (req, res) => {
  const { customerName, phone, address, items } = req.body;

  if (!customerName || !phone || !address || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'customerName, phone, address and items are required' });
  }

  const products = db.get('products').value();
  let total = 0;
  const orderItems = [];
  const itemIds = new Set();
  for (const item of items) {
    if (!item || itemIds.has(item.id)) {
      return res.status(400).json({ error: 'Each product may appear only once in an order' });
    }
    itemIds.add(item.id);
    const product = products.find(p => p.id === item.id);
    if (!product) {
      return res.status(400).json({ error: `Product not found: ${item.id}` });
    }
    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ error: 'Each item quantity must be a positive integer' });
    }
    if (qty > product.stock) {
      return res.status(400).json({ error: `${product.name} does not have enough stock` });
    }
    total += product.price * qty;
    orderItems.push({ id: product.id, name: product.name, price: product.price, qty });
  }

  orderItems.forEach(item => {
    db.get('products').find({ id: item.id }).assign({
      stock: products.find(product => product.id === item.id).stock - item.qty
    }).write();
  });

  const order = {
    id: randomUUID(),
    customerName,
    phone,
    address,
    items: orderItems,
    total,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.get('orders').push(order).write();
  res.status(201).json(order);
});

// GET /api/orders - admin only, view all orders
router.get('/', requireAdmin, (req, res) => {
  const orders = [...db.get('orders').value()].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  res.json(orders);
});

module.exports = router;
