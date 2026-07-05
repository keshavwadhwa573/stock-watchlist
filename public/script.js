// script.js
// Handles login/register, searching for a stock quote, adding it to the
// watchlist, and refreshing live prices.

const API_BASE = '/api';
let authToken = localStorage.getItem('token') || null;
let currentUsername = localStorage.getItem('username') || null;
let lastSearchedSymbol = null;

const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const tabButtons = document.querySelectorAll('.tab-btn');
const logoutBtn = document.getElementById('logout-btn');
const welcomeMsg = document.getElementById('welcome-msg');

const searchForm = document.getElementById('search-form');
const searchResult = document.getElementById('search-result');
const searchError = document.getElementById('search-error');
const watchlistBody = document.getElementById('watchlist-body');
const emptyState = document.getElementById('empty-state');
const refreshBtn = document.getElementById('refresh-btn');

if (authToken) { showApp(); } else { showAuth(); }

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    loginForm.classList.toggle('hidden', tab !== 'login');
    registerForm.classList.toggle('hidden', tab !== 'register');
  });
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('register-username').value.trim();
  const password = document.getElementById('register-password').value;
  const errorEl = document.getElementById('register-error');
  errorEl.textContent = '';

  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) { errorEl.textContent = data.error; return; }
    await loginRequest(username, password);
  } catch (err) {
    errorEl.textContent = 'Could not reach server';
  }
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';

  const ok = await loginRequest(username, password);
  if (!ok) errorEl.textContent = 'Invalid username or password';
});

async function loginRequest(username, password) {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) return false;

    authToken = data.token;
    currentUsername = data.username;
    localStorage.setItem('token', authToken);
    localStorage.setItem('username', currentUsername);
    showApp();
    return true;
  } catch (err) {
    return false;
  }
}

logoutBtn.addEventListener('click', () => {
  authToken = null;
  currentUsername = null;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  showAuth();
});

function showAuth() {
  authScreen.classList.remove('hidden');
  appScreen.classList.add('hidden');
}

function showApp() {
  authScreen.classList.add('hidden');
  appScreen.classList.remove('hidden');
  welcomeMsg.textContent = `Signed in as ${currentUsername}`;
  loadWatchlist();
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
      ...options.headers
    }
  });
  if (res.status === 401 || res.status === 403) {
    showAuth();
    throw new Error('Session expired');
  }
  return res;
}

// ---------- Search ----------
searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const symbol = document.getElementById('search-symbol').value.trim().toUpperCase();
  searchError.textContent = '';
  searchResult.classList.add('hidden');

  try {
    const res = await apiFetch(`/watchlist/search/${encodeURIComponent(symbol)}`);
    const data = await res.json();

    if (!res.ok) {
      searchError.textContent = data.error;
      return;
    }

    lastSearchedSymbol = data.symbol;
    searchResult.classList.remove('hidden');
    searchResult.innerHTML = `
      <span class="quote-symbol">${escapeHtml(data.symbol)} — $${data.currentPrice.toFixed(2)}</span>
      <button type="button" id="add-to-watchlist-btn">Add to watchlist</button>
    `;
    document.getElementById('add-to-watchlist-btn').addEventListener('click', addToWatchlist);
  } catch (err) {
    searchError.textContent = 'Could not reach server';
  }
});

async function addToWatchlist() {
  if (!lastSearchedSymbol) return;

  const res = await apiFetch('/watchlist', {
    method: 'POST',
    body: JSON.stringify({ symbol: lastSearchedSymbol })
  });
  const data = await res.json();

  if (!res.ok) {
    searchError.textContent = data.error;
    return;
  }

  searchResult.classList.add('hidden');
  searchForm.reset();
  loadWatchlist();
}

// ---------- Watchlist ----------
refreshBtn.addEventListener('click', () => loadWatchlist());

async function loadWatchlist() {
  const res = await apiFetch('/watchlist');
  const items = await res.json();

  watchlistBody.innerHTML = '';

  if (items.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  items.forEach(item => {
    const tr = document.createElement('tr');

    if (item.error) {
      tr.innerHTML = `
        <td>${escapeHtml(item.symbol)}</td>
        <td colspan="2" class="form-error">${escapeHtml(item.error)}</td>
        <td><button class="row-delete" data-id="${item.id}">Remove</button></td>
      `;
    } else {
      const changeClass = item.change >= 0 ? 'change-positive' : 'change-negative';
      const changeSign = item.change >= 0 ? '+' : '';
      tr.innerHTML = `
        <td>${escapeHtml(item.symbol)}</td>
        <td class="price">$${item.currentPrice.toFixed(2)}</td>
        <td class="change ${changeClass}">${changeSign}${item.change.toFixed(2)} (${changeSign}${item.percentChange.toFixed(2)}%)</td>
        <td><button class="row-delete" data-id="${item.id}">Remove</button></td>
      `;
    }
    watchlistBody.appendChild(tr);
  });

  document.querySelectorAll('.row-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/watchlist/${btn.dataset.id}`, { method: 'DELETE' });
      loadWatchlist();
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
