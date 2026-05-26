const API_BASE = 'http://localhost:5002';

let currentUser = JSON.parse(localStorage.getItem('currentUser'));
let cart = JSON.parse(localStorage.getItem('cart')) || [];

function saveState() {
  localStorage.setItem('currentUser', JSON.stringify(currentUser));
  localStorage.setItem('cart', JSON.stringify(cart));
}

function clearState() {
  currentUser = null;
  cart = [];
  saveState();
}

function showMessage(message, isError = false) {
  alert(message);
  if (isError) {
    console.error(message);
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(Number(value || 0));
}

function updateAuthLinks() {
  const accountLink = document.getElementById('account-link');
  const logoutLink = document.getElementById('logout-link');

  if (!accountLink || !logoutLink) {
    return;
  }

  if (currentUser) {
    accountLink.textContent = `Hi, ${currentUser.name}`;
    accountLink.href = 'orders.html';
    logoutLink.style.display = 'inline-block';
  } else {
    accountLink.textContent = 'Login';
    accountLink.href = 'login.html';
    logoutLink.style.display = 'none';
  }
}

function logout() {
  clearState();
  updateAuthLinks();
  showMessage('You have been logged out.');
  window.location.href = 'login.html';
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json'
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

async function handleRegisterSubmit(event) {
  event.preventDefault();

  const form = event.target;
  const payload = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    password: form.password.value,
    phone: form.phone.value.trim(),
    address: form.address.value.trim()
  };

  if (!payload.name || !payload.email || !payload.password) {
    showMessage('Name, email, and password are required.');
    return;
  }

  try {
    const data = await apiRequest('/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (data.success) {
      showMessage(data.message || 'Account created successfully!');
      window.location.href = 'login.html';
      return;
    }

    showMessage(data.message || 'Registration failed.');
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function handleLoginSubmit(event) {
  event.preventDefault();

  const form = event.target;
  const payload = {
    email: form.email.value.trim(),
    password: form.password.value
  };

  if (!payload.email || !payload.password) {
    showMessage('Email and password are required.');
    return;
  }

  try {
    const data = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (!data.success) {
      showMessage(data.message || 'Invalid login details.');
      return;
    }

    currentUser = data.user;
    saveState();
    updateAuthLinks();
    showMessage('Login successful!');
    window.location.href = 'products.html';
  } catch (error) {
    showMessage(error.message, true);
  }
}

function addToCart(product) {
  cart.push({
    id: product.id,
    name: product.name,
    price: Number(product.price)
  });

  saveState();
  showMessage(`${product.name} added to cart.`);
}

function renderCart() {
  const cartItems = document.getElementById('cart-items');
  const cartTotal = document.getElementById('cart-total');
  const checkoutButton = document.getElementById('checkout-button');

  if (!cartItems || !cartTotal) {
    return;
  }

  cartItems.innerHTML = '';

  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="empty-state">Your cart is empty.</p>';
    cartTotal.textContent = 'Total: ' + formatCurrency(0);
    if (checkoutButton) {
      checkoutButton.disabled = true;
    }
    return;
  }

  let total = 0;

  cart.forEach(item => {
    total += Number(item.price);
    cartItems.innerHTML += `
      <div class="cart-item">
        <h3>${item.name}</h3>
        <p>${formatCurrency(item.price)}</p>
      </div>
    `;
  });

  cartTotal.textContent = 'Total: ' + formatCurrency(total);

  if (checkoutButton) {
    checkoutButton.disabled = false;
  }
}

async function loadProducts() {
  const productList = document.getElementById('product-list');

  if (!productList) {
    return;
  }

  try {
    const products = await apiRequest('/products');

    productList.innerHTML = '';

    if (!Array.isArray(products) || products.length === 0) {
      productList.innerHTML = '<p class="empty-state">No products are available right now.</p>';
      return;
    }

    products.forEach(product => {
      productList.innerHTML += `
        <div class="product-card">
          <h3>${product.name}</h3>
          <p>${product.description || 'Fresh item from BetterToBuy.'}</p>
          <p class="product-category">${product.category || 'General'}</p>
          <h4>${formatCurrency(product.price)}</h4>
          <button type="button" onclick='addToCart(${JSON.stringify(product).replace(/'/g, "\\'")})'>Add to Cart</button>
        </div>
      `;
    });
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function placeOrder() {
  if (!currentUser) {
    showMessage('Please login before placing an order.');
    window.location.href = 'login.html';
    return;
  }

  if (cart.length === 0) {
    showMessage('Your cart is empty.');
    return;
  }

  const total = cart.reduce((sum, item) => sum + Number(item.price), 0);

  try {
    const data = await apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify({
        user_id: currentUser.id,
        total_amount: total,
        status: 'Pending',
        items: cart.map(item => ({
          id: item.id,
          name: item.name,
          price: Number(item.price),
          quantity: 1
        }))
      })
    });

    showMessage(data.message || 'Order placed successfully!');
    cart = [];
    saveState();
    renderCart();
    window.location.href = 'orders.html';
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function loadOrders() {
  const orderList = document.getElementById('order-list');

  if (!orderList) {
    return;
  }

  if (!currentUser) {
    orderList.innerHTML = '<p class="empty-state">Please login to view your orders.</p>';
    return;
  }

  try {
    const orders = await apiRequest(`/orders/${currentUser.id}`);

    orderList.innerHTML = '';

    if (!Array.isArray(orders) || orders.length === 0) {
      orderList.innerHTML = '<p class="empty-state">No orders have been placed yet.</p>';
      return;
    }

    orders.forEach(order => {
      orderList.innerHTML += `
        <div class="order-item">
          <h3>Order ID: ${order.id}</h3>
          <p>Total Amount: ${formatCurrency(order.total_amount)}</p>
          <p>Status: ${order.status}</p>
        </div>
      `;
    });
  } catch (error) {
    showMessage(error.message, true);
  }
}

const TRACKING_STAGES = [
  'Order Confirmation',
  'Processing',
  'Dispatched',
  'In Transit',
  'Out For Delivery',
  'Delivered'
];

function getTrackingStageIndex(status) {
  const normalized = String(status || '').trim().toLowerCase();

  const stageMap = {
    'order confirmation': 0,
    'confirmed': 0,
    'pending': 0,
    'processing': 1,
    'dispatched': 2,
    'in transit': 3,
    'out for delivery': 4,
    'delivered': 5
  };

  return stageMap[normalized] ?? -1;
}

function renderTrackingTimeline(order) {
  const trackingResult = document.getElementById('tracking-result');

  if (!trackingResult) {
    return;
  }

  const currentStage = getTrackingStageIndex(order.status);

  const products = Array.isArray(order.products) && order.products.length > 0
    ? order.products.map(product => `
      <div class="tracking-product-item">
        <div>
          <p class="detail-label">Product</p>
          <h3>${product.product_name || 'Product'}</h3>
        </div>
        <div>
          <p class="detail-label">Product ID</p>
          <h3>${product.product_id || 'N/A'}</h3>
        </div>
        <div>
          <p class="detail-label">Quantity</p>
          <h3>${product.quantity || 1}</h3>
        </div>
        <div>
          <p class="detail-label">Price</p>
          <h3>${formatCurrency(product.price)}</h3>
        </div>
      </div>`).join('')
    : '<p class="empty-state">No product details are available for this order.</p>';

  trackingResult.innerHTML = `
    <div class="tracking-summary">
      <h3>Order #${order.id}</h3>
      <p>Current status: <strong>${order.status || 'Unknown'}</strong></p>
      <p>Total amount: ${formatCurrency(order.total_amount)}</p>
    </div>

    <div class="tracking-details">
      <div>
        <p class="detail-label">Customer</p>
        <h3>${order.user_name || 'Customer'}</h3>
      </div>
      <div>
        <p class="detail-label">Email</p>
        <h3>${order.email || 'Not provided'}</h3>
      </div>
      <div>
        <p class="detail-label">Phone</p>
        <h3>${order.phone || 'Not provided'}</h3>
      </div>
      <div>
        <p class="detail-label">Shipping address</p>
        <h3>${order.address || 'Shipping details not available'}</h3>
      </div>
    </div>

    <div class="tracking-products">
      <h3>Product details</h3>
      ${products}
    </div>

    <div class="tracking-steps">
      ${TRACKING_STAGES.map((stage, index) => `
        <div class="tracking-step ${index <= currentStage ? 'is-complete' : ''} ${index === currentStage ? 'is-active' : ''}">
          <div class="tracking-step-icon">${index < currentStage ? '✓' : index === currentStage ? '●' : '○'}</div>
          <div class="tracking-step-content">
            <h3>${stage}</h3>
            <p>${index < currentStage ? 'Completed' : index === currentStage ? 'Currently in progress' : 'Pending'}</p>
          </div>
        </div>
        ${index < TRACKING_STAGES.length - 1 ? '<div class="tracking-arrow">↓</div>' : ''}
      `).join('')}
    </div>
  `;
}

async function handleTrackOrderSubmit(event) {
  event.preventDefault();

  const form = event.target;
  const orderId = form.orderId.value.trim();

  if (!orderId) {
    showMessage('Please enter an order ID.');
    return;
  }

  try {
    const order = await apiRequest(`/track-order/${orderId}`);
    renderTrackingTimeline(order);
  } catch (error) {
    showMessage(error.message, true);
    const trackingResult = document.getElementById('tracking-result');

    if (trackingResult) {
      trackingResult.innerHTML = '<p class="empty-state">No order found for that ID.</p>';
    }
  }
}

function initPage() {
  updateAuthLinks();

  const page = document.body.dataset.page;

  if (page === 'register') {
    const form = document.getElementById('register-form');
    if (form) {
      form.addEventListener('submit', handleRegisterSubmit);
    }
  }

  if (page === 'login') {
    const form = document.getElementById('login-form');
    if (form) {
      form.addEventListener('submit', handleLoginSubmit);
    }
  }

  if (page === 'products') {
    loadProducts();
  }

  if (page === 'cart') {
    renderCart();
  }

  if (page === 'orders') {
    loadOrders();
  }

  if (page === 'track-order') {
    const form = document.getElementById('track-order-form');
    if (form) {
      form.addEventListener('submit', handleTrackOrderSubmit);
    }
  }
}

window.addEventListener('DOMContentLoaded', initPage);

window.logout = logout;
window.placeOrder = placeOrder;
window.addToCart = addToCart;
window.loadProducts = loadProducts;
window.renderCart = renderCart;
window.loadOrders = loadOrders;