/* =============================================================
   WealthPilot frontend application
   Vanilla JS single-page app talking to the Spring Boot REST API.
   ============================================================= */

const API_BASE = '/api';

const state = {
  token: localStorage.getItem('wp_token') || null,
  user: JSON.parse(localStorage.getItem('wp_user') || 'null'),
  accounts: [],
  investments: [],
  goals: [],
  transactions: [],
  charts: {}
};

/* ---------------- API helper ---------------- */

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 || res.status === 403) {
    logout();
    throw new Error('Session expired. Please sign in again.');
  }

  let body = null;
  const text = await res.text();
  if (text) {
    try { body = JSON.parse(text); } catch (e) { body = null; }
  }

  if (!res.ok) {
    const message = (body && (body.error || Object.values(body)[0])) || 'Something went wrong';
    throw new Error(message);
  }
  return body;
}

/* ---------------- Formatting helpers ---------------- */

function fmtMoney(value) {
  const n = Number(value || 0);
  return n.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
});
}

function fmtDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function titleCase(s) {
  return String(s || '').toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function showToast(message, type = 'default') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  requestAnimationFrame(() => {
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3200);
  });
}

/* ---------------- Auth flow ---------------- */

function initAuthScreen() {
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      document.getElementById('login-form').classList.toggle('hidden', target !== 'login');
      document.getElementById('register-form').classList.toggle('hidden', target !== 'register');
    });
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('login-error');
    errorEl.textContent = '';
    try {
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      onAuthSuccess(data);
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('register-error');
    errorEl.textContent = '';
    try {
      const name = document.getElementById('register-name').value.trim();
      const email = document.getElementById('register-email').value.trim();
      const password = document.getElementById('register-password').value;
      const data = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
      onAuthSuccess(data);
      showToast(`Welcome to WealthPilot, ${data.name.split(' ')[0]}!`, 'success');
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });
}

function onAuthSuccess(data) {
  state.token = data.token;
  state.user = { name: data.name, email: data.email };
  localStorage.setItem('wp_token', state.token);
  localStorage.setItem('wp_user', JSON.stringify(state.user));
  showApp();
}

function logout() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('wp_token');
  localStorage.removeItem('wp_user');
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
}

/* ---------------- App shell / navigation ---------------- */

function showApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');

  document.getElementById('user-name').textContent = state.user.name;
  document.getElementById('user-email').textContent = state.user.email;
  document.getElementById('user-avatar').textContent = state.user.name.charAt(0).toUpperCase();

  loadAllData();
}

function initNav() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      item.classList.add('active');
      document.getElementById(`view-${item.dataset.view}`).classList.add('active');
    });
  });

  document.getElementById('logout-btn').addEventListener('click', logout);
}

/* ---------------- Data loading ---------------- */

async function loadAllData() {
  try {
    const [accounts, investments, goals, transactions, summary] = await Promise.all([
      api('/accounts'),
      api('/investments'),
      api('/goals'),
      api('/transactions'),
      api('/dashboard/summary')
    ]);
    state.accounts = accounts;
    state.investments = investments;
    state.goals = goals;
    state.transactions = transactions;

    renderDashboard(summary);
    renderAccounts();
    renderInvestments();
    renderGoals();
    renderTransactions();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function refreshDashboard() {
  try {
    const summary = await api('/dashboard/summary');
    renderDashboard(summary);
  } catch (err) { /* silent */ }
}

/* ---------------- Dashboard rendering ---------------- */

function renderDashboard(summary) {
  document.getElementById('stat-networth').textContent = fmtMoney(summary.netWorth);
  document.getElementById('stat-assets').textContent = fmtMoney(summary.totalAssets);
  document.getElementById('stat-liabilities').textContent = fmtMoney(summary.totalLiabilities);

  const savingsEl = document.getElementById('stat-savings');
  savingsEl.textContent = fmtMoney(summary.monthlySavings);
  savingsEl.classList.toggle('negative', summary.monthlySavings < 0);
  savingsEl.classList.toggle('positive', summary.monthlySavings >= 0);

  document.getElementById('inv-invested').textContent = fmtMoney(summary.totalInvestedValue);
  document.getElementById('inv-current').textContent = fmtMoney(summary.totalCurrentInvestmentValue);
  const glEl = document.getElementById('inv-gainloss');
  glEl.textContent = fmtMoney(summary.totalInvestmentGainLoss);
  glEl.style.color = summary.totalInvestmentGainLoss >= 0 ? 'var(--emerald)' : 'var(--brick)';

  renderIncomeExpenseChart(summary.monthlyIncome, summary.monthlyExpense);
  renderExpenseCategoryChart(summary.expenseByCategory);
  renderInvestmentChart(summary.totalInvestedValue, summary.totalCurrentInvestmentValue);
  renderGoalProgress(summary.goalsProgress);
}

function destroyChart(key) {
  if (state.charts[key]) { state.charts[key].destroy(); delete state.charts[key]; }
}

function renderIncomeExpenseChart(income, expense) {
  destroyChart('incomeExpense');
  const ctx = document.getElementById('chart-income-expense');
  state.charts.incomeExpense = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['This Month'],
      datasets: [
        { label: 'Income', data: [income], backgroundColor: '#1F7A5C', borderRadius: 6, maxBarThickness: 60 },
        { label: 'Expense', data: [expense], backgroundColor: '#B4453D', borderRadius: 6, maxBarThickness: 60 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 12 } } } },
      scales: { y: { beginAtZero: true, ticks: { callback: v => '$' + v } } }
    }
  });
}

function renderExpenseCategoryChart(byCategory) {
  destroyChart('expenseCategory');
  const ctx = document.getElementById('chart-expense-category');
  const labels = Object.keys(byCategory || {});
  const data = Object.values(byCategory || {});
  const palette = ['#A9812D', '#1F7A5C', '#B4453D', '#0B1220', '#5B7FA6', '#C08552', '#7A5C99', '#3E8E7E'];

  if (labels.length === 0) {
    ctx.getContext('2d').clearRect(0, 0, ctx.width, ctx.height);
    return;
  }

  state.charts.expenseCategory = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels.map(titleCase),
      datasets: [{ data, backgroundColor: palette, borderWidth: 0 }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } }
    }
  });
}

function renderInvestmentChart(invested, current) {
  destroyChart('investment');
  const ctx = document.getElementById('chart-investment');
  state.charts.investment = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Invested', 'Current Value'],
      datasets: [{
        data: [invested, current],
        backgroundColor: ['#5B7FA6', '#A9812D'],
        borderRadius: 6,
        maxBarThickness: 70
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, ticks: { callback: v => '₹' + v } } }
    }
  });
}

function renderGoalProgress(goalsProgress) {
  const container = document.getElementById('goal-progress-list');
  if (!goalsProgress || goalsProgress.length === 0) {
    container.innerHTML = '<div class="empty-state">No goals yet. Add one from the Goals tab.</div>';
    return;
  }
  container.innerHTML = goalsProgress.map(g => `
    <div class="goal-progress-item">
      <div class="goal-progress-top">
        <span class="name">${escapeHtml(g.name)}</span>
        <span class="pct">${g.percentComplete}%</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${g.percentComplete}%"></div></div>
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* ---------------- Accounts ---------------- */

function renderAccounts() {
  const container = document.getElementById('accounts-list');
  if (state.accounts.length === 0) {
    container.innerHTML = '<div class="empty-state">No accounts yet. Add your first bank, investment, or credit account.</div>';
    return;
  }
  container.innerHTML = state.accounts.map(a => `
    <div class="entity-card">
      <div class="entity-card-top">
        <div>
          <p class="entity-name">${escapeHtml(a.name)}</p>
          <p class="entity-sub">${escapeHtml(a.institution || 'No institution set')}</p>
        </div>
        <span class="entity-tag">${titleCase(a.type)}</span>
      </div>
      <div class="entity-value">${fmtMoney(a.balance)}</div>
      <div class="entity-actions">
        <button class="btn btn-secondary" style="flex:1" onclick="openAccountModal(${a.id})">Edit</button>
        <button class="btn btn-danger-ghost" onclick="deleteAccount(${a.id})">Delete</button>
      </div>
    </div>
  `).join('');
}

function openAccountModal(id) {
  const account = id ? state.accounts.find(a => a.id === id) : null;
  openModal(account ? 'Edit Account' : 'Add Account', `
    <div class="field-group">
      <label>Account Name</label>
      <input type="text" id="f-name" value="${account ? escapeHtml(account.name) : ''}" placeholder="e.g. Chase Checking" required>
    </div>
    <div class="field-group">
      <label>Institution</label>
      <input type="text" id="f-institution" value="${account ? escapeHtml(account.institution || '') : ''}" placeholder="e.g. Chase Bank">
    </div>
    <div class="field-row">
      <div class="field-group">
        <label>Type</label>
        <select id="f-type">
          ${['BANK', 'INVESTMENT', 'CREDIT_CARD', 'CASH', 'LOAN', 'OTHER'].map(t =>
            `<option value="${t}" ${account && account.type === t ? 'selected' : ''}>${titleCase(t)}</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label>Balance</label>
        <input type="number" step="0.01" id="f-balance" value="${account ? account.balance : ''}" placeholder="0.00" required>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-secondary" id="cancel-btn">Cancel</button>
      <button class="btn btn-primary" id="save-btn">${account ? 'Save Changes' : 'Add Account'}</button>
    </div>
  `);

  document.getElementById('cancel-btn').addEventListener('click', closeModal);
  document.getElementById('save-btn').addEventListener('click', async () => {
    const payload = {
      name: document.getElementById('f-name').value.trim(),
      institution: document.getElementById('f-institution').value.trim(),
      type: document.getElementById('f-type').value,
      balance: parseFloat(document.getElementById('f-balance').value || '0')
    };
    if (!payload.name) { showToast('Account name is required', 'error'); return; }
    try {
      if (account) await api(`/accounts/${account.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/accounts', { method: 'POST', body: JSON.stringify(payload) });
      closeModal();
      showToast(account ? 'Account updated' : 'Account added', 'success');
      await loadAllData();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

async function deleteAccount(id) {
  if (!confirm('Delete this account? This cannot be undone.')) return;
  try {
    await api(`/accounts/${id}`, { method: 'DELETE' });
    showToast('Account deleted', 'success');
    await loadAllData();
  } catch (err) { showToast(err.message, 'error'); }
}

/* ---------------- Transactions ---------------- */

function renderTransactions() {
  const tbody = document.getElementById('transactions-table-body');
  if (state.transactions.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No transactions recorded yet.</td></tr>';
    return;
  }
  tbody.innerHTML = state.transactions.map(t => `
    <tr>
      <td>${fmtDate(t.date)}</td>
      <td>${escapeHtml(t.description)}</td>
      <td>${escapeHtml(titleCase(t.category))}</td>
      <td>${t.account ? escapeHtml(t.account.name) : '—'}</td>
      <td><span class="pill pill-${t.type.toLowerCase()}">${titleCase(t.type)}</span></td>
      <td class="${t.type === 'INCOME' ? 'amount-income' : 'amount-expense'}">
        ${t.type === 'INCOME' ? '+' : '-'}${fmtMoney(t.amount)}
      </td>
      <td><button class="btn btn-danger-ghost" onclick="deleteTransaction(${t.id})">Delete</button></td>
    </tr>
  `).join('');
}

function openTransactionModal() {
  const accountOptions = state.accounts.map(a => `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('');
  openModal('Add Transaction', `
    <div class="field-group">
      <label>Description</label>
      <input type="text" id="f-description" placeholder="e.g. Grocery shopping" required>
    </div>
    <div class="field-row">
      <div class="field-group">
        <label>Type</label>
        <select id="f-type">
          <option value="EXPENSE">Expense</option>
          <option value="INCOME">Income</option>
        </select>
      </div>
      <div class="field-group">
        <label>Amount</label>
        <input type="number" step="0.01" id="f-amount" placeholder="0.00" required>
      </div>
    </div>
    <div class="field-row">
      <div class="field-group">
        <label>Category</label>
        <input type="text" id="f-category" placeholder="e.g. Groceries, Salary" required>
      </div>
      <div class="field-group">
        <label>Date</label>
        <input type="date" id="f-date" value="${new Date().toISOString().slice(0,10)}" required>
      </div>
    </div>
    <div class="field-group">
      <label>Account (optional)</label>
      <select id="f-account">
        <option value="">No linked account</option>
        ${accountOptions}
      </select>
    </div>
    <div class="modal-actions">
      <button class="btn btn-secondary" id="cancel-btn">Cancel</button>
      <button class="btn btn-primary" id="save-btn">Add Transaction</button>
    </div>
  `);

  document.getElementById('cancel-btn').addEventListener('click', closeModal);
  document.getElementById('save-btn').addEventListener('click', async () => {
    const accountId = document.getElementById('f-account').value;
    const payload = {
      description: document.getElementById('f-description').value.trim(),
      type: document.getElementById('f-type').value,
      amount: parseFloat(document.getElementById('f-amount').value || '0'),
      category: document.getElementById('f-category').value.trim(),
      date: document.getElementById('f-date').value,
      account: accountId ? { id: parseInt(accountId) } : null
    };
    if (!payload.description || !payload.category || !payload.amount) {
      showToast('Please fill in all required fields', 'error'); return;
    }
    try {
      await api('/transactions', { method: 'POST', body: JSON.stringify(payload) });
      closeModal();
      showToast('Transaction added', 'success');
      await loadAllData();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  try {
    await api(`/transactions/${id}`, { method: 'DELETE' });
    showToast('Transaction deleted', 'success');
    await loadAllData();
  } catch (err) { showToast(err.message, 'error'); }
}

/* ---------------- Investments ---------------- */

function renderInvestments() {
  const container = document.getElementById('investments-list');
  if (state.investments.length === 0) {
    container.innerHTML = '<div class="empty-state">No investments tracked yet.</div>';
    return;
  }
  container.innerHTML = state.investments.map(inv => {
    const invested = inv.quantity * inv.buyPrice;
    const current = inv.quantity * inv.currentPrice;
    const gain = current - invested;
    const pct = invested === 0 ? 0 : (gain / invested) * 100;
    return `
    <div class="entity-card">
      <div class="entity-card-top">
        <div>
          <p class="entity-name">${escapeHtml(inv.name)}</p>
          <p class="entity-sub">${inv.quantity} units @ ${fmtMoney(inv.buyPrice)}</p>
        </div>
        <span class="entity-tag">${titleCase(inv.type)}</span>
      </div>
      <div class="entity-value">${fmtMoney(current)}</div>
      <div class="entity-meta-row">
        <span>Invested: ${fmtMoney(invested)}</span>
        <span class="${gain >= 0 ? 'gain' : 'loss'}">${gain >= 0 ? '+' : ''}${fmtMoney(gain)} (${pct.toFixed(1)}%)</span>
      </div>
      <div class="entity-actions">
        <button class="btn btn-secondary" style="flex:1" onclick="openInvestmentModal(${inv.id})">Edit</button>
        <button class="btn btn-danger-ghost" onclick="deleteInvestment(${inv.id})">Delete</button>
      </div>
    </div>`;
  }).join('');
}

function openInvestmentModal(id) {
  const inv = id ? state.investments.find(i => i.id === id) : null;
  openModal(inv ? 'Edit Investment' : 'Add Investment', `
    <div class="field-group">
      <label>Name</label>
      <input type="text" id="f-name" value="${inv ? escapeHtml(inv.name) : ''}" placeholder="e.g. Apple Inc. (AAPL)" required>
    </div>
    <div class="field-row">
      <div class="field-group">
        <label>Type</label>
        <select id="f-type">
          ${['STOCK', 'MUTUAL_FUND', 'ETF', 'CRYPTO', 'BOND', 'GOLD', 'REAL_ESTATE', 'OTHER'].map(t =>
            `<option value="${t}" ${inv && inv.type === t ? 'selected' : ''}>${titleCase(t)}</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label>Quantity</label>
        <input type="number" step="0.0001" id="f-quantity" value="${inv ? inv.quantity : ''}" placeholder="10" required>
      </div>
    </div>
    <div class="field-row">
      <div class="field-group">
        <label>Buy Price / Unit</label>
        <input type="number" step="0.01" id="f-buyprice" value="${inv ? inv.buyPrice : ''}" placeholder="150.00" required>
      </div>
      <div class="field-group">
        <label>Current Price / Unit</label>
        <input type="number" step="0.01" id="f-currentprice" value="${inv ? inv.currentPrice : ''}" placeholder="175.00" required>
      </div>
    </div>
    <div class="field-group">
      <label>Purchase Date</label>
      <input type="date" id="f-date" value="${inv && inv.purchaseDate ? inv.purchaseDate : new Date().toISOString().slice(0,10)}">
    </div>
    <div class="modal-actions">
      <button class="btn btn-secondary" id="cancel-btn">Cancel</button>
      <button class="btn btn-primary" id="save-btn">${inv ? 'Save Changes' : 'Add Investment'}</button>
    </div>
  `);

  document.getElementById('cancel-btn').addEventListener('click', closeModal);
  document.getElementById('save-btn').addEventListener('click', async () => {
    const payload = {
      name: document.getElementById('f-name').value.trim(),
      type: document.getElementById('f-type').value,
      quantity: parseFloat(document.getElementById('f-quantity').value || '0'),
      buyPrice: parseFloat(document.getElementById('f-buyprice').value || '0'),
      currentPrice: parseFloat(document.getElementById('f-currentprice').value || '0'),
      purchaseDate: document.getElementById('f-date').value
    };
    if (!payload.name || !payload.quantity || !payload.buyPrice) {
      showToast('Please fill in all required fields', 'error'); return;
    }
    try {
      if (inv) await api(`/investments/${inv.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/investments', { method: 'POST', body: JSON.stringify(payload) });
      closeModal();
      showToast(inv ? 'Investment updated' : 'Investment added', 'success');
      await loadAllData();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

async function deleteInvestment(id) {
  if (!confirm('Delete this investment?')) return;
  try {
    await api(`/investments/${id}`, { method: 'DELETE' });
    showToast('Investment deleted', 'success');
    await loadAllData();
  } catch (err) { showToast(err.message, 'error'); }
}

/* ---------------- Goals ---------------- */

function renderGoals() {
  const container = document.getElementById('goals-list');
  if (state.goals.length === 0) {
    container.innerHTML = '<div class="empty-state">No goals yet. Set your first savings goal.</div>';
    return;
  }
  container.innerHTML = state.goals.map(g => {
    const pct = g.targetAmount === 0 ? 0 : Math.min(100, (g.currentAmount / g.targetAmount) * 100);
    return `
    <div class="entity-card">
      <div class="entity-card-top">
        <div>
          <p class="entity-name">${escapeHtml(g.name)}</p>
          <p class="entity-sub">${g.deadline ? 'Target date: ' + fmtDate(g.deadline) : 'No deadline set'}</p>
        </div>
        <span class="entity-tag">${pct.toFixed(0)}%</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="entity-meta-row">
        <span>${fmtMoney(g.currentAmount)} saved</span>
        <span>Goal: ${fmtMoney(g.targetAmount)}</span>
      </div>
      <div class="entity-actions">
        <button class="btn btn-secondary" style="flex:1" onclick="openGoalModal(${g.id})">Edit</button>
        <button class="btn btn-danger-ghost" onclick="deleteGoal(${g.id})">Delete</button>
      </div>
    </div>`;
  }).join('');
}

function openGoalModal(id) {
  const goal = id ? state.goals.find(g => g.id === id) : null;
  openModal(goal ? 'Edit Goal' : 'Add Goal', `
    <div class="field-group">
      <label>Goal Name</label>
      <input type="text" id="f-name" value="${goal ? escapeHtml(goal.name) : ''}" placeholder="e.g. Emergency Fund" required>
    </div>
    <div class="field-row">
      <div class="field-group">
        <label>Target Amount</label>
        <input type="number" step="0.01" id="f-target" value="${goal ? goal.targetAmount : ''}" placeholder="10000" required>
      </div>
      <div class="field-group">
        <label>Current Amount</label>
        <input type="number" step="0.01" id="f-current" value="${goal ? goal.currentAmount : '0'}" placeholder="0">
      </div>
    </div>
    <div class="field-group">
      <label>Target Date</label>
      <input type="date" id="f-deadline" value="${goal && goal.deadline ? goal.deadline : ''}">
    </div>
    <div class="field-group">
      <label>Notes</label>
      <textarea id="f-notes" rows="2" placeholder="Optional notes">${goal ? escapeHtml(goal.notes || '') : ''}</textarea>
    </div>
    <div class="modal-actions">
      <button class="btn btn-secondary" id="cancel-btn">Cancel</button>
      <button class="btn btn-primary" id="save-btn">${goal ? 'Save Changes' : 'Add Goal'}</button>
    </div>
  `);

  document.getElementById('cancel-btn').addEventListener('click', closeModal);
  document.getElementById('save-btn').addEventListener('click', async () => {
    const payload = {
      name: document.getElementById('f-name').value.trim(),
      targetAmount: parseFloat(document.getElementById('f-target').value || '0'),
      currentAmount: parseFloat(document.getElementById('f-current').value || '0'),
      deadline: document.getElementById('f-deadline').value || null,
      notes: document.getElementById('f-notes').value.trim()
    };
    if (!payload.name || !payload.targetAmount) {
      showToast('Please fill in all required fields', 'error'); return;
    }
    try {
      if (goal) await api(`/goals/${goal.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/goals', { method: 'POST', body: JSON.stringify(payload) });
      closeModal();
      showToast(goal ? 'Goal updated' : 'Goal added', 'success');
      await loadAllData();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

async function deleteGoal(id) {
  if (!confirm('Delete this goal?')) return;
  try {
    await api(`/goals/${id}`, { method: 'DELETE' });
    showToast('Goal deleted', 'success');
    await loadAllData();
  } catch (err) { showToast(err.message, 'error'); }
}

/* ---------------- Modal helpers ---------------- */

function openModal(title, bodyHtml) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

/* ---------------- Init ---------------- */

document.addEventListener('DOMContentLoaded', () => {
  initAuthScreen();
  initNav();

  document.getElementById('add-account-btn').addEventListener('click', () => openAccountModal(null));
  document.getElementById('add-transaction-btn').addEventListener('click', () => openTransactionModal());
  document.getElementById('add-investment-btn').addEventListener('click', () => openInvestmentModal(null));
  document.getElementById('add-goal-btn').addEventListener('click', () => openGoalModal(null));

  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') closeModal();
  });

  if (state.token && state.user) {
    showApp();
  }
});
