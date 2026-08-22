// public/js/admin.js
const API_ORIGIN = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? window.location.origin
  : 'https://artfits.onrender.com';
const API = `${API_ORIGIN}/api`;

const el = {
  loginScreen: document.getElementById('loginScreen'),
  loginForm: document.getElementById('loginForm'),
  loginError: document.getElementById('loginError'),
  dashboard: document.getElementById('dashboard'),
  logoutBtn: document.getElementById('logoutBtn'),
  navItems: document.querySelectorAll('.admin-nav__item'),
  productForm: document.getElementById('productForm'),
  productFormMsg: document.getElementById('productFormMsg'),
  adminProductList: document.getElementById('adminProductList'),
  productCount: document.getElementById('productCount'),
  categoryList: document.getElementById('categoryList'),
  orderList: document.getElementById('orderList'),
  orderCount: document.getElementById('orderCount'),
  toast: document.getElementById('toast')
};

function getToken() { return localStorage.getItem('artfits_admin_token'); }
function setToken(t) { localStorage.setItem('artfits_admin_token', t); }
function clearToken() { localStorage.removeItem('artfits_admin_token'); }

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}` };
}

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

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// ---------------------------------------------------------------- auth
el.loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  el.loginError.hidden = true;
  const password = new FormData(el.loginForm).get('password');

  try {
    const res = await fetch(`${API}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');

    setToken(data.token);
    enterDashboard();
  } catch (err) {
    el.loginError.textContent = err.message;
    el.loginError.hidden = false;
  }
});

el.logoutBtn.addEventListener('click', () => {
  clearToken();
  location.reload();
});

function enterDashboard() {
  el.loginScreen.hidden = true;
  el.dashboard.hidden = false;
  loadProducts().catch(err => showToast(err.message, true));
}

// ---------------------------------------------------------------- nav
el.navItems.forEach(btn => {
  btn.addEventListener('click', () => {
    el.navItems.forEach(b => b.classList.remove('admin-nav__item--active'));
    btn.classList.add('admin-nav__item--active');
    document.querySelectorAll('.admin-panel').forEach(p => (p.hidden = true));
    document.getElementById(`panel-${btn.dataset.panel}`).hidden = false;
    if (btn.dataset.panel === 'orders') loadOrders();
  });
});

// ---------------------------------------------------------------- products
async function loadProducts() {
  const res = await fetch(`${API}/products`);
  if (!res.ok) throw new Error('Could not load products');
  const products = await res.json();
  renderProductList(products);
  renderCategoryOptions(products);
}

function renderCategoryOptions(products) {
  const cats = [...new Set(products.map(p => p.category))];
  el.categoryList.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">`).join('');
}

function renderProductList(products) {
  el.productCount.textContent = `${products.length} item${products.length !== 1 ? 's' : ''}`;
  if (products.length === 0) {
    el.adminProductList.innerHTML = '<p class="admin-empty">No products yet — add your first one on the left.</p>';
    return;
  }
  el.adminProductList.innerHTML = products.map(p => `
    <div class="admin-product-row" data-id="${p.id}">
      <div class="admin-product-row__thumb">
        ${p.image ? `<img src="${assetUrl(p.image)}" alt="">` : ''}
      </div>
      <div>
        <div class="admin-product-row__name">${escapeHtml(p.name)}</div>
        <div class="admin-product-row__meta">${escapeHtml(p.category)}</div>
      </div>
      <div class="admin-product-row__price">${money(p.price)}</div>
      <div class="admin-product-row__stock">${p.stock} in stock</div>
      <button class="admin-product-row__delete" data-id="${p.id}">Delete</button>
    </div>
  `).join('');
}

el.productForm.addEventListener('submit', async e => {
  e.preventDefault();
  const formData = new FormData(el.productForm);
  el.productFormMsg.hidden = true;

  try {
    const res = await fetch(`${API}/products`, {
      method: 'POST',
      headers: authHeaders(),
      body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');

    el.productForm.reset();
    el.productFormMsg.textContent = `"${data.name}" was added.`;
    el.productFormMsg.className = 'admin-form__msg admin-form__msg--success';
    el.productFormMsg.hidden = false;
    loadProducts();
  } catch (err) {
    el.productFormMsg.textContent = err.message;
    el.productFormMsg.className = 'admin-form__msg admin-form__msg--error';
    el.productFormMsg.hidden = false;
  }
});

el.adminProductList.addEventListener('click', async e => {
  const btn = e.target.closest('.admin-product-row__delete');
  if (!btn) return;
  const id = btn.dataset.id;
  const row = btn.closest('.admin-product-row');
  const name = row.querySelector('.admin-product-row__name').textContent;

  if (!confirm(`Delete "${name}"? This can't be undone.`)) return;

  try {
    const res = await fetch(`${API}/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Delete failed');
    showToast(`"${name}" deleted`);
    loadProducts();
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------------------------------------------------------- orders
async function loadOrders() {
  const res = await fetch(`${API}/orders`, { headers: authHeaders() });
  if (!res.ok) {
    el.orderList.innerHTML = '<p class="admin-empty">Could not load orders.</p>';
    return;
  }
  const orders = await res.json();
  el.orderCount.textContent = `${orders.length} order${orders.length !== 1 ? 's' : ''}`;
  if (orders.length === 0) {
    el.orderList.innerHTML = '<p class="admin-empty">No orders yet.</p>';
    return;
  }
  el.orderList.innerHTML = orders.map(o => `
    <div class="order-row">
      <div class="order-row__head">
        <span class="order-row__customer">${escapeHtml(o.customerName)}</span>
        <span class="order-row__total">${money(o.total)}</span>
      </div>
      <div class="order-row__meta">${escapeHtml(o.phone)} &middot; ${escapeHtml(o.address)} &middot; ${new Date(o.createdAt).toLocaleString()}</div>
      <div class="order-row__items">${o.items.map(i => `${i.qty}&times; ${escapeHtml(i.name)}`).join('<span> , </span>')}</div>
    </div>
  `).join('');
}

// ---------------------------------------------------------------- init
(function init() {
  if (getToken()) {
    enterDashboard();
  }
})();
