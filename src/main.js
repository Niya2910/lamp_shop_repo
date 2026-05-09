import './style.css';
import { products } from './data.js';

// --- Global Observer ---
const scrollObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('reveal-visible');
    } else {
      entry.target.classList.remove('reveal-visible');
    }
  });
}, {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
});

const observeRevealElements = () => {
  document.querySelectorAll('.reveal-on-scroll:not(.reveal-observed)').forEach(el => {
    scrollObserver.observe(el);
    el.classList.add('reveal-observed');
  });
};

// --- State Management ---
const startApp = () => {
  // 1. Check Previous Preferences
  const savedLight = localStorage.getItem('lumiere_light') === 'on';
  if (savedLight) {
    document.body.classList.add('light-on');
    document.getElementById('global-light-toggle').checked = true;
  }

  // 2. Render Products
  renderProducts(products);

  // 3. Update Cart Count
  updateCartIcon();

  // 4. Update Category Counts
  updateCategoryCounts();

  // 4.5 Initialize Auth System
  initAuth();

  // 5. Reveal App
  setTimeout(() => {
    document.body.classList.add('loaded');
  }, 100);

  // 6. Parallax Effect & Scroll Light Automation
  window.addEventListener('scroll', () => {
    const scrollPos = window.scrollY;

    // Parallax
    const heroBg = document.querySelector('.hero-bg');
    if (heroBg) {
      heroBg.style.transform = `translateY(${scrollPos * 0.4}px)`;
    }

    // Light Automation
    const toggle = document.getElementById('global-light-toggle');
    if (scrollPos > 100) {
      // Scroll Down -> Light OFF
      if (document.body.classList.contains('light-on')) {
        document.body.classList.remove('light-on');
        toggle.checked = false;
        localStorage.setItem('lumiere_light', 'off');
      }
    } else {
      // Scroll Up -> Light ON
      if (!document.body.classList.contains('light-on')) {
        document.body.classList.add('light-on');
        toggle.checked = true;
        localStorage.setItem('lumiere_light', 'on');
      }
    }
  });

  // 6. Init Scroll Reveal
  observeRevealElements();
};

// --- Render Logic ---
// --- Render Logic ---
const renderProducts = (productList) => {
  const grid = document.getElementById('product-grid');
  grid.innerHTML = productList.map((product, index) => {
    // Stagger delay for grid items
    const delay = (index % 4) * 0.15;
    return `
        <div class="product-card reveal-on-scroll" data-id="${product.id}" style="transition-delay: ${delay}s;">
            <div class="product-img-wrapper">
                <button class="card-light-toggle" onclick="toggleCardLight(this, ${product.id})" aria-label="Toggle Light">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                    <circle cx="12" cy="12" r="3"/> <!-- Basic sun icon -->
                  </svg>
                </button>
                <img src="${product.image_off}" class="product-img off" alt="${product.name} Off">
                <img src="${product.image_on}" class="product-img on" alt="${product.name} On">
                <div class="add-to-cart-overlay">
                    <button class="add-btn" onclick="addToCart(${product.id})">Add to Cart</button>
                </div>
            </div>
            <div class="product-info" style="position: relative;">
                <h3>${product.name} ${product.id <= 4 || product.id >= 9 ? '<sup style="color: #6C9BCF; font-size: 0.6rem; margin-left: 2px;">New!</sup>' : ''}</h3>
                <span class="product-price">From ₹${product.price.toLocaleString('en-IN')}</span>
            </div>
        </div>
    `;
  }).join('');

  // Update count in header
  document.getElementById('total-products-count').innerText = productList.length;

  // Re-init reveal observer for new elements
  observeRevealElements();
};

const updateCategoryCounts = () => {
  const wallCount = products.filter(p => p.category === 'wall').length;
  const floorCount = products.filter(p => p.category === 'floor').length;
  const pendantCount = products.filter(p => p.category === 'pendant').length;

  const wallEl = document.getElementById('wall-count');
  if (wallEl) wallEl.innerText = `${wallCount} Products`;

  const floorEl = document.getElementById('floor-count');
  if (floorEl) floorEl.innerText = `${floorCount} Products`;

  const pendantEl = document.getElementById('pendant-count');
  if (pendantEl) pendantEl.innerText = `${pendantCount} Products`;
};

// --- Individual Light Toggle Logic ---
window.toggleCardLight = (btn, id) => {
  const card = btn.closest('.product-card');
  card.classList.toggle('light-active');

  // Optional: Sync minimal sun icon state or leave as style change
};

// --- Global Light Toggle Logic (App Atmosphere Only) ---
const lightToggle = document.getElementById('global-light-toggle');

lightToggle.addEventListener('change', (e) => {
  if (e.target.checked) {
    document.body.classList.add('light-on');
    localStorage.setItem('lumiere_light', 'on');
    // Global toggle no longer forces all products, but could if desired.
    // user requested "separate light toggle so... independently"
  } else {
    document.body.classList.remove('light-on');
    localStorage.setItem('lumiere_light', 'off');
  }
});

// --- Cart & Auth Logic ---
let cart = JSON.parse(localStorage.getItem('lumiere_cart')) || [];
let currentUser = JSON.parse(localStorage.getItem('lumiere_user')) || null;
let pendingCartItem = null;

// Auth UI Setup
const authModal = document.getElementById('auth-modal');
const accountBtn = document.querySelector('.account-btn');
const authCloseBtn = document.querySelector('.auth-close');
const authForm = document.getElementById('auth-form');
const authSwitchBtn = document.getElementById('auth-switch-btn');
const authTitle = document.getElementById('auth-title');
const authSubtitle = document.getElementById('auth-subtitle');
const nameGroup = document.getElementById('name-group');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authSwitchText = document.getElementById('auth-switch-text');

let isSignUp = false;

const initAuth = () => {
  accountBtn.addEventListener('click', () => {
    if (currentUser) {
      // If logged in, maybe show profile or logout
      if (confirm('You are logged in as ' + currentUser.email + '.\nDo you want to logout?')) {
        currentUser = null;
        cart = []; // clear cart on logout
        saveCart();
        localStorage.removeItem('lumiere_user');
        alert('You have been logged out.');
      }
    } else {
      openAuthModal();
    }
  });

  authCloseBtn.addEventListener('click', () => {
    authModal.classList.remove('open');
    pendingCartItem = null; // Clear pending addition
  });

  // Switch between Sign In / Sign Up
  authSwitchBtn.addEventListener('click', () => {
    isSignUp = !isSignUp;
    if (isSignUp) {
      authTitle.innerText = "Create Account";
      authSubtitle.innerText = "Join LUMIÈRE to manage orders and fast checkout.";
      nameGroup.style.display = "block";
      document.getElementById('auth-name').required = true;
      authSubmitBtn.innerText = "Sign Up";
      authSwitchText.innerText = "Already have an account?";
      authSwitchBtn.innerText = "Sign In";
    } else {
      authTitle.innerText = "Sign In";
      authSubtitle.innerText = "Log in to add items to your cart and checkout.";
      nameGroup.style.display = "none";
      document.getElementById('auth-name').required = false;
      authSubmitBtn.innerText = "Sign In";
      authSwitchText.innerText = "Don't have an account?";
      authSwitchBtn.innerText = "Sign Up";
    }
  });

  authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('auth-email').value;
    const pwd = document.getElementById('auth-password').value;
    
    // Mock Authentication Logic
    currentUser = { email: email, name: document.getElementById('auth-name').value || 'User' };
    localStorage.setItem('lumiere_user', JSON.stringify(currentUser));
    
    // Close modal
    authModal.classList.remove('open');
    authForm.reset();

    // If they were trying to add an item to cart, do it now
    if (pendingCartItem) {
      processAddToCart(pendingCartItem);
      pendingCartItem = null;
    } else {
      alert('Welcome, ' + currentUser.name + '!');
    }
  });
};

const openAuthModal = () => {
  authModal.classList.add('open');
};

window.addToCart = (id) => {
  if (!currentUser) {
    // Intercept with Auth
    pendingCartItem = id;
    openAuthModal();
  } else {
    // Direct Add
    processAddToCart(id);
  }
};

const processAddToCart = (id) => {
  const product = products.find(p => p.id === id);
  const existingItem = cart.find(item => item.id === id);

  if (existingItem) {
    existingItem.quantity++;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  saveCart();
  openCartSidebar();
};

const saveCart = () => {
  localStorage.setItem('lumiere_cart', JSON.stringify(cart));
  updateCartIcon();
  renderCartItems();
};

const updateCartIcon = () => {
  const count = cart.reduce((acc, item) => acc + item.quantity, 0);
  document.querySelector('.cart-count').innerText = count;
};

const renderCartItems = () => {
  const cartContainer = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');

  if (cart.length === 0) {
    cartContainer.innerHTML = '<p class="empty-msg">Your cart is empty.</p>';
    totalEl.innerText = '₹0.00';
    return;
  }

  let total = 0;
  cartContainer.innerHTML = cart.map(item => {
    total += item.price * item.quantity;
    return `
            <div class="cart-item">
                <img src="${item.image_off}" alt="${item.name}">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p>₹${item.price.toLocaleString('en-IN')}</p>
                    <div class="qty-controls">
                        <button onclick="changeQty(${item.id}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="changeQty(${item.id}, 1)">+</button>
                    </div>
                </div>
                <button onclick="removeFromCart(${item.id})" class="remove-btn">&times;</button>
            </div>
        `;
  }).join('');

  totalEl.innerText = '₹' + total.toLocaleString('en-IN');
};

window.changeQty = (id, change) => {
  const item = cart.find(i => i.id === id);
  if (item) {
    item.quantity += change;
    if (item.quantity <= 0) {
      removeFromCart(id);
    } else {
      saveCart();
    }
  }
};

window.removeFromCart = (id) => {
  cart = cart.filter(item => item.id !== id);
  saveCart();
};

// Sidebar Toggle
const cartSidebar = document.getElementById('cart-sidebar');
const cartOverlay = document.getElementById('cart-overlay');
const closeCartBtn = document.querySelector('.close-cart');
const cartToggleBtn = document.querySelector('.cart-btn-toggle');

const openCartSidebar = () => {
  document.body.classList.add('cart-open');
  cartSidebar.style.transform = 'translateX(0)';
  cartOverlay.style.opacity = '1';
  cartOverlay.style.pointerEvents = 'all';
  renderCartItems(); // Ensure fresh render
};

const closeCartSidebar = () => {
  document.body.classList.remove('cart-open');
  cartSidebar.style.transform = 'translateX(100%)';
  cartOverlay.style.opacity = '0';
  cartOverlay.style.pointerEvents = 'none';
};

cartToggleBtn.addEventListener('click', openCartSidebar);
closeCartBtn.addEventListener('click', closeCartSidebar);
cartOverlay.addEventListener('click', closeCartSidebar);


// --- Filter & Sort Logic ---
const filterToggleBtn = document.querySelector('.filter-toggle-btn');
const filterPanel = document.getElementById('filter-panel');
const sortSelect = document.getElementById('sort-select');
const categoryInputs = document.querySelectorAll('.filter-group input[type="checkbox"]');

filterToggleBtn.addEventListener('click', () => {
  filterPanel.classList.toggle('open');
  filterToggleBtn.innerText = filterPanel.classList.contains('open') ? '- Close Filter' : '+ Filter';
});

const applyFilters = () => {
  // 1. Categories
  const checkedCats = Array.from(categoryInputs)
    .filter(input => input.checked)
    .map(input => input.value);

  let filtered = products;
  if (checkedCats.length > 0 && !checkedCats.includes('all')) {
    filtered = products.filter(p => checkedCats.includes(p.category));
  }

  // 2. Sort
  const sortVal = sortSelect.value;
  if (sortVal === 'price-low') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortVal === 'price-high') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sortVal === 'newest') {
    filtered.sort((a, b) => b.id - a.id); // Simple ID sort for mock newest
  }

  renderProducts(filtered);
};

categoryInputs.forEach(input => {
  input.addEventListener('change', (e) => {
    if (e.target.value === 'all' && e.target.checked) {
      // Uncheck others if 'All' is checked
      categoryInputs.forEach(i => { if (i !== e.target) i.checked = false; });
    } else if (e.target.value !== 'all') {
      // Uncheck 'All' if specific category checked
      document.querySelector('input[value="all"]').checked = false;
    }
    applyFilters();
  });
});

sortSelect.addEventListener('change', applyFilters);

// Collection Card Click Logic
const collectionCards = document.querySelectorAll('.collection-card');
collectionCards.forEach(card => {
  card.addEventListener('click', () => {
    const category = card.dataset.category;
    if (category) {
      // Uncheck all category inputs
      categoryInputs.forEach(input => input.checked = false);
      // Check the selected category input
      const targetInput = document.querySelector(`input[value="${category}"]`);
      if (targetInput) targetInput.checked = true;
      
      applyFilters();

      // Scroll to shop section
      document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// View Toggle
const viewButtons = document.querySelectorAll('.view-btn');
const productGrid = document.getElementById('product-grid');

viewButtons.forEach(btn => {
  btn.addEventListener('click', (e) => {
    // Remove active class
    viewButtons.forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');

    // Remove previous view classes
    productGrid.classList.remove('view-small', 'view-medium', 'view-large');

    // Add new view class
    const view = e.target.dataset.view; // small, medium, large
    productGrid.classList.add(`view-${view}`);
  });
});


// Init
startApp();
console.log('LUMIÈRE App Initialized');
