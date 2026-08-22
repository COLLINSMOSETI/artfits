// public/js/main.js
// Storefront logic: fetch products from the API, render the grid,
// manage a cart in localStorage, and submit checkout as an order.

const API_ORIGIN = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? window.location.origin
  : 'https://artfits.onrender.com';
const API = `${API_ORIGIN}/api`;
const state = {
  products: [],
  categories: [],
  activeCategory: 'All',
  search: '',
  cart: JSON.parse(localStorage.getItem('artfits_cart') || '[]')
};

const el = {
  grid: document.getElementById('productGrid'),
  empty: document.getElementById('emptyState'),
  resultCount: document.getElementById('resultCount'),
  categoryStrip: document.getElementById('categoryStrip'),
  searchInput: document.getElementById('searchInput'),
  searchBtn: document.getElementById('searchBtn'),
  cartToggle: document.getElementById('cartToggle'),
  cartCount: document.getElementById('cartCount'),
  cartOverlay: document.getElementById('cartOverlay'),
  cartDrawer: document.getElementById('cartDrawer'),
  cartClose: document.getElementById('cartClose'),
  cartItems: document.getElementById('cartItems'),
  cartTotal: document.getElementById('cartTotal'),
  checkoutBtn: document.getElementById('checkoutBtn'),
  checkoutOverlay: document.getElementById('checkoutOverlay'),
  checkoutModal: document.getElementById('checkoutModal'),
  checkoutClose: document.getElementById('checkoutClose'),
  checkoutForm: document.getElementById('checkoutForm'),
  toast: document.getElementById('toast')
};

function money(n) {
  return 'KSh ' + Number(n).toLocaleString('en-KE');
}

function assetUrl(url) {
  return url && url.startsWith('/') ? `${API_ORIGIN}${url}` : url;
}

function showToast(message, isError = false) {
  el.toast.textContent = message;
  el.toast.className = 'toast' + (isError ? ' toast--error' : '');
  el.toast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => (el.toast.hidden = true), 2600);
}

// ---------------------------------------------------------------- fetching
async function loadCategories() {
  const res = await fetch(`${API}/products/categories`);
  if (!res.ok) throw new Error('Could not load product categories');
  state.categories = await res.json();
  el.categoryStrip.querySelectorAll('.chip:not([data-category="All"])').forEach(c => c.remove());
  state.categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.dataset.category = cat;
    btn.textContent = cat;
    el.categoryStrip.appendChild(btn);
  });
}

async function loadProducts() {
  const params = new URLSearchParams();
  if (state.activeCategory !== 'All') params.set('category', state.activeCategory);
  if (state.search) params.set('search', state.search);

  const res = await fetch(`${API}/products?${params.toString()}`);
  if (!res.ok) throw new Error('Could not load products');
  state.products = await res.json();
  renderProducts();
}

// ---------------------------------------------------------------- rendering
function renderProducts() {
  el.grid.innerHTML = '';
  el.empty.hidden = state.products.length !== 0;
  el.resultCount.textContent = state.products.length
    ? `${state.products.length} item${state.products.length > 1 ? 's' : ''}`
    : '';

  state.products.forEach(p => {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.innerHTML = `
      <div class="product-card__image">
        ${p.image
          ? `<img src="${assetUrl(p.image)}" alt="${escapeHtml(p.name)}">`
          : `<span class="product-card__placeholder">${escapeHtml(p.name[0] || 'A')}</span>`}
      </div>
      <div class="product-card__body">
        <span class="product-card__category">${escapeHtml(p.category)}</span>
        <h3 class="product-card__name">${escapeHtml(p.name)}</h3>
        <span class="product-card__price mono">${money(p.price)}</span>
        <span class="product-card__stock">${p.stock > 0 ? p.stock + ' in stock' : 'Out of stock'}</span>
        <button class="product-card__add" data-id="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
          ${p.stock <= 0 ? 'Out of stock' : 'Add to cart'}
        </button>
      </div>
    `;
    el.grid.appendChild(card);
  });
}

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// ---------------------------------------------------------------- cart
function saveCart() {
  localStorage.setItem('artfits_cart', JSON.stringify(state.cart));
  updateCartCount();
}

function updateCartCount() {
  const count = state.cart.reduce((sum, i) => sum + i.qty, 0);
  el.cartCount.textContent = count;
}

function addToCart(product) {
  const existing = state.cart.find(i => i.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 });
  }
  saveCart();
  showToast(`${product.name} added to cart`);
}

function changeQty(id, delta) {
  const item = state.cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) state.cart = state.cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function removeFromCart(id) {
  state.cart = state.cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function cartTotal() {
  return state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
}

function renderCart() {
  el.cartItems.innerHTML = '';
  if (state.cart.length === 0) {
    el.cartItems.innerHTML = '<p class="cart-drawer__empty">Your cart is empty.</p>';
  } else {
    state.cart.forEach(item => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <div class="cart-item__thumb">
          ${item.image ? `<img src="${assetUrl(item.image)}" alt="">` : ''}
        </div>
        <div class="cart-item__info">
          <p class="cart-item__name">${escapeHtml(item.name)}</p>
          <span class="cart-item__price mono">${money(item.price)}</span>
          <div class="cart-item__qty">
            <button data-action="dec" data-id="${item.id}">&minus;</button>
            <span>${item.qty}</span>
            <button data-action="inc" data-id="${item.id}">+</button>
            <button class="cart-item__remove" data-action="remove" data-id="${item.id}">Remove</button>
          </div>
        </div>
      `;
      el.cartItems.appendChild(row);
    });
  }
  el.cartTotal.textContent = money(cartTotal());
}

// ---------------------------------------------------------------- events
el.grid.addEventListener('click', e => {
  const btn = e.target.closest('.product-card__add');
  if (!btn || btn.disabled) return;
  const product = state.products.find(p => p.id === btn.dataset.id);
  if (product) addToCart(product);
});

el.categoryStrip.addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  state.activeCategory = chip.dataset.category;
  el.categoryStrip.querySelectorAll('.chip').forEach(c => c.classList.remove('chip--active'));
  chip.classList.add('chip--active');
  loadProducts();
});

let searchTimer;
el.searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = el.searchInput.value.trim();
    loadProducts();
  }, 350);
});
el.searchBtn.addEventListener('click', () => {
  state.search = el.searchInput.value.trim();
  loadProducts();
});

el.cartToggle.addEventListener('click', () => {
  renderCart();
  el.cartOverlay.hidden = false;
  el.cartDrawer.hidden = false;
});
function closeCart() {
  el.cartOverlay.hidden = true;
  el.cartDrawer.hidden = true;
}
el.cartClose.addEventListener('click', closeCart);
el.cartOverlay.addEventListener('click', closeCart);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !el.cartDrawer.hidden) closeCart();
});

el.cartItems.addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === 'inc') changeQty(id, 1);
  if (action === 'dec') changeQty(id, -1);
  if (action === 'remove') removeFromCart(id);
});

el.checkoutBtn.addEventListener('click', () => {
  if (state.cart.length === 0) {
    showToast('Your cart is empty', true);
    return;
  }
  closeCart();
  el.checkoutOverlay.hidden = false;
  el.checkoutModal.hidden = false;
});
function closeCheckout() {
  el.checkoutOverlay.hidden = true;
  el.checkoutModal.hidden = true;
}
el.checkoutClose.addEventListener('click', closeCheckout);
el.checkoutOverlay.addEventListener('click', closeCheckout);

el.checkoutForm.addEventListener('submit', async e => {
  e.preventDefault();
  const formData = new FormData(el.checkoutForm);
  const payload = {
    customerName: formData.get('customerName'),
    phone: formData.get('phone'),
    address: formData.get('address'),
    items: state.cart.map(i => ({ id: i.id, qty: i.qty }))
  };

  try {
    const res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Order failed');

    state.cart = [];
    saveCart();
    closeCheckout();
    el.checkoutForm.reset();
    showToast('Order placed! We\'ll call you to confirm delivery.');
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------------------------------------------------------- init
(async function init() {
  try {
    updateCartCount();
    await loadCategories();
    await loadProducts();
  } catch (err) {
    showToast(err.message, true);
  }
})();
