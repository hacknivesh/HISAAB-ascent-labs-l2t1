const STORAGE_KEY = 'hisaabLedgerDataV1';

const CATEGORY_META = {
  Food: { icon: '🍽️', color: '#10b981', label: 'Food' },
  Travel: { icon: '🚗', color: '#38bdf8', label: 'Travel' },
  Stay: { icon: '🏨', color: '#f5c451', label: 'Stay' },
  Fun: { icon: '🎟️', color: '#a78bfa', label: 'Activities' },
  Utilities: { icon: '⚡', color: '#fb923c', label: 'Utilities' },
  Settlement: { icon: '🤝', color: '#64748b', label: 'Settlement' }
};

const AVATAR_PALETTE = ['#10b981', '#f5c451', '#38bdf8', '#a78bfa', '#fb7185', '#34d399', '#fbbf24'];

// Default Starter Data (2 Realistic Multi-Group Workspaces)
function getSeedData() {
  return {
    activeGroupId: 'grp-goa',
    groups: [
      {
        id: 'grp-goa',
        name: 'Goa Road Trip',
        icon: '🏖️',
        desc: '4-day coastal squad trip — fuel, stays & beach shacks',
        members: ['Nivesh', 'Sahil', 'Aarav', 'Riya'],
        expenses: [
          {
            id: 'exp-1',
            title: 'Anjuna Beach Villa (2 Nights)',
            amount: 9600,
            payer: 'Nivesh',
            category: 'Stay',
            splitBetween: ['Nivesh', 'Sahil', 'Aarav', 'Riya'],
            date: 'Dec 08'
          },
          {
            id: 'exp-2',
            title: 'SUV Fuel & Express Toll',
            amount: 3200,
            payer: 'Sahil',
            category: 'Travel',
            splitBetween: ['Nivesh', 'Sahil', 'Aarav', 'Riya'],
            date: 'Dec 09'
          },
          {
            id: 'exp-3',
            title: 'Sunset Shack Dinner & Mocktails',
            amount: 2800,
            payer: 'Riya',
            category: 'Food',
            splitBetween: ['Nivesh', 'Sahil', 'Aarav', 'Riya'],
            date: 'Dec 09'
          },
          {
            id: 'exp-4',
            title: 'Water Sports & Jet Ski Pass',
            amount: 1800,
            payer: 'Sahil',
            category: 'Fun',
            splitBetween: ['Nivesh', 'Sahil', 'Aarav'],
            date: 'Dec 10'
          }
        ]
      },
      {
        id: 'grp-flat',
        name: 'Hostel Wing 304',
        icon: '🏠',
        desc: 'Monthly Wi-Fi, late-night snacks & utilities',
        members: ['Nivesh', 'Dev', 'Karan'],
        expenses: [
          {
            id: 'exp-f1',
            title: 'Fiber Broadband Bill (Dec)',
            amount: 1200,
            payer: 'Nivesh',
            category: 'Utilities',
            splitBetween: ['Nivesh', 'Dev', 'Karan'],
            date: 'Dec 02'
          },
          {
            id: 'exp-f2',
            title: 'Late-Night Pizza & Cold Coffee',
            amount: 1050,
            payer: 'Dev',
            category: 'Food',
            splitBetween: ['Nivesh', 'Dev', 'Karan'],
            date: 'Dec 06'
          }
        ]
      }
    ]
  };
}

// State
let appState = loadState();
let selectedNewEmoji = '🏖️';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.groups) && parsed.groups.length > 0) {
        return parsed;
      }
    }
  } catch (_) {}
  return getSeedData();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

function getActiveGroup() {
  return appState.groups.find(g => g.id === appState.activeGroupId) || appState.groups[0];
}

// =========================================
// HELPERS
// =========================================
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function formatINR(amount) {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  });
  return `₹${formatted}`;
}

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

function getInitials(name) {
  return name.trim().split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase();
}

function showToast(message, isWarn = false) {
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = `toast ${isWarn ? 'warn' : ''}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(25px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}

// =========================================
// CORE ALGORITHM: MINIMUM TRANSACTIONS ENGINE
// Works in integer paise to prevent float drift
// =========================================
function calculateLedgerMetrics(group) {
  const balancesPaise = {};
  const paidByMember = {};
  group.members.forEach(m => {
    balancesPaise[m] = 0;
    paidByMember[m] = 0;
  });

  let totalRealSpend = 0;
  const categoryTotals = {};

  group.expenses.forEach(exp => {
    const amountPaise = Math.round(Number(exp.amount) * 100);
    const participants = (exp.splitBetween && exp.splitBetween.length > 0)
      ? exp.splitBetween.filter(m => group.members.includes(m))
      : [...group.members];

    if (participants.length === 0) return;

    // Payer gets credited full amount
    if (balancesPaise[exp.payer] !== undefined) {
      balancesPaise[exp.payer] += amountPaise;
      if (exp.category !== 'Settlement') {
        paidByMember[exp.payer] += Number(exp.amount);
      }
    }

    // Divide equally in paise & distribute remainder paise cleanly
    const baseShare = Math.floor(amountPaise / participants.length);
    let remainder = amountPaise - baseShare * participants.length;

    participants.forEach(person => {
      const share = baseShare + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder--;
      balancesPaise[person] -= share;
    });

    if (exp.category !== 'Settlement') {
      totalRealSpend += Number(exp.amount);
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + Number(exp.amount);
    }
  });

  // Greedy Min-Cash-Flow Matching
  const debtors = [];
  const creditors = [];

  Object.entries(balancesPaise).forEach(([name, bal]) => {
    if (bal < -1) debtors.push({ name, amount: -bal });
    else if (bal > 1) creditors.push({ name, amount: bal });
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const settlePaise = Math.min(debtors[i].amount, creditors[j].amount);
    if (settlePaise > 1) {
      transfers.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Number((settlePaise / 100).toFixed(2))
      });
    }
    debtors[i].amount -= settlePaise;
    creditors[j].amount -= settlePaise;
    if (debtors[i].amount <= 1) i++;
    if (creditors[j].amount <= 1) j++;
  }

  // Convert net balances to rupees
  const netBalances = {};
  Object.entries(balancesPaise).forEach(([k, v]) => {
    netBalances[k] = Math.abs(v) <= 1 ? 0 : Number((v / 100).toFixed(2));
  });

  // Top payer
  let topPayer = '—';
  let topPayerAmt = 0;
  Object.entries(paidByMember).forEach(([name, amt]) => {
    if (amt > topPayerAmt) {
      topPayerAmt = amt;
      topPayer = name;
    }
  });

  return {
    totalRealSpend,
    netBalances,
    transfers,
    categoryTotals,
    topPayer,
    topPayerAmt
  };
}

// =========================================
// RENDER PIPELINE
// =========================================
function renderApp() {
  saveState();
  const group = getActiveGroup();
  appState.activeGroupId = group.id;
  const metrics = calculateLedgerMetrics(group);

  renderSidebar();
  renderHeader(group);
  renderKPIs(group, metrics);
  renderMembers(group, metrics);
  renderSettlements(group, metrics);
  renderBalancesAndCategories(group, metrics);
  renderExpenseLedger(group);
}

function renderSidebar() {
  const list = document.getElementById('groupList');
  list.innerHTML = appState.groups.map(g => {
    const active = g.id === appState.activeGroupId ? 'active' : '';
    const spend = g.expenses
      .filter(e => e.category !== 'Settlement')
      .reduce((acc, e) => acc + Number(e.amount), 0);

    return `
      <div class="group-item ${active}" onclick="switchGroup('${g.id}')">
        <div class="group-item-left">
          <span class="group-item-icon">${g.icon}</span>
          <div class="group-item-info">
            <strong>${escapeHtml(g.name)}</strong>
            <small>${g.members.length} members • ${formatINR(spend)}</small>
          </div>
        </div>
        ${appState.groups.length > 1
          ? `<button type="button" class="del-group-btn" title="Delete Group" onclick="event.stopPropagation(); deleteGroup('${g.id}')">✕</button>`
          : ''}
      </div>
    `;
  }).join('');
}

function renderHeader(group) {
  document.getElementById('activeGroupIcon').textContent = group.icon;
  document.getElementById('activeGroupName').textContent = group.name;
  document.getElementById('activeGroupDesc').textContent = group.desc || 'Shared squad expense workspace';
  document.getElementById('memberCountPill').textContent = `${group.members.length} ${group.members.length === 1 ? 'Member' : 'Members'}`;
}

function renderKPIs(group, metrics) {
  const realExpenses = group.expenses.filter(e => e.category !== 'Settlement');
  const avg = group.members.length > 0 ? metrics.totalRealSpend / group.members.length : 0;

  document.getElementById('kpiTotalSpend').textContent = formatINR(metrics.totalRealSpend);
  document.getElementById('kpiExpenseCount').textContent = `${realExpenses.length} ${realExpenses.length === 1 ? 'expense' : 'expenses'} logged`;
  document.getElementById('kpiAvgSpend').textContent = formatINR(avg);
  document.getElementById('kpiTransfersCount').textContent = metrics.transfers.length;
  document.getElementById('kpiEfficiency').textContent = realExpenses.length > 0
    ? `${realExpenses.length} bills → ${metrics.transfers.length} transfers`
    : 'No pending debts';
  document.getElementById('kpiTopPayer').textContent = metrics.topPayer;
  document.getElementById('kpiTopPayerAmt').textContent = `${formatINR(metrics.topPayerAmt)} paid so far`;
}

function renderMembers(group, metrics) {
  const roster = document.getElementById('memberRoster');
  roster.innerHTML = group.members.map(name => {
    const bal = metrics.netBalances[name] || 0;
    const cls = bal > 0 ? 'pos' : bal < 0 ? 'neg' : 'zero';
    const label = bal > 0 ? `+${formatINR(bal)}` : bal < 0 ? `-${formatINR(bal)}` : 'Settled';
    const bg = getAvatarColor(name);

    return `
      <div class="member-pill">
        <span class="avatar-dot" style="background:${bg}">${getInitials(name)}</span>
        <span>${escapeHtml(name)}</span>
        <span class="member-bal-tag ${cls}">${label}</span>
        <button type="button" class="remove-member-x" title="Remove ${escapeHtml(name)}" onclick="removeMember('${escapeHtml(name)}')">✕</button>
      </div>
    `;
  }).join('');
}

function renderSettlements(group, metrics) {
  const container = document.getElementById('settlementList');
  const badge = document.getElementById('optimizationBadge');
  badge.textContent = `${metrics.transfers.length} ${metrics.transfers.length === 1 ? 'TRANSFER' : 'TRANSFERS'}`;

  if (metrics.transfers.length === 0) {
    container.innerHTML = `
      <div class="all-settled-state">
        <div class="settled-badge-big">✓</div>
        <h4>Everyone is completely settled!</h4>
        <p>Zero pending balances in ${escapeHtml(group.name)}. Log a new expense anytime to recalculate.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = metrics.transfers.map((t, idx) => `
    <div class="transfer-card" style="animation-delay: ${idx * 0.06}s">
      <div class="transfer-flow">
        <div class="flow-person">
          <span class="avatar-dot" style="background:${getAvatarColor(t.from)}">${getInitials(t.from)}</span>
          <span>${escapeHtml(t.from)}</span>
        </div>

        <div class="flow-connector">
          <span class="flow-amount">${formatINR(t.amount)}</span>
          <div class="flow-line"></div>
        </div>

        <div class="flow-person">
          <span class="avatar-dot" style="background:${getAvatarColor(t.to)}">${getInitials(t.to)}</span>
          <span>${escapeHtml(t.to)}</span>
        </div>
      </div>

      <button type="button" class="settle-now-btn" onclick="recordSettlement('${escapeHtml(t.from)}', '${escapeHtml(t.to)}', ${t.amount})">
        ✓ Mark Paid
      </button>
    </div>
  `).join('');
}

function renderBalancesAndCategories(group, metrics) {
  const balContainer = document.getElementById('balanceBars');
  const maxAbs = Math.max(1, ...Object.values(metrics.netBalances).map(v => Math.abs(v)));

  balContainer.innerHTML = group.members.map(name => {
    const val = metrics.netBalances[name] || 0;
    const widthPct = Math.round((Math.abs(val) / maxAbs) * 100);
    const cls = val > 0 ? 'pos' : val < 0 ? 'neg' : 'zero';
    const text = val > 0 ? `Gets back ${formatINR(val)}` : val < 0 ? `Owes ${formatINR(val)}` : 'Settled ₹0';

    return `
      <div class="bal-row">
        <div class="bal-row-top">
          <span>${escapeHtml(name)}</span>
          <strong class="${cls}">${text}</strong>
        </div>
        <div class="bal-track">
          <div class="bal-fill ${cls}" style="width: ${val === 0 ? 0 : Math.max(6, widthPct)}%"></div>
        </div>
      </div>
    `;
  }).join('');

  // Category Breakdown Bar
  const barTrack = document.getElementById('categoryBarTrack');
  const legend = document.getElementById('categoryLegend');
  const entries = Object.entries(metrics.categoryTotals).sort((a, b) => b[1] - a[1]);

  if (entries.length === 0 || metrics.totalRealSpend <= 0) {
    barTrack.innerHTML = '';
    legend.innerHTML = `<span class="legend-item">Log expenses to see category distribution.</span>`;
    return;
  }

  barTrack.innerHTML = entries.map(([cat, amt]) => {
    const pct = (amt / metrics.totalRealSpend) * 100;
    const meta = CATEGORY_META[cat] || CATEGORY_META.Utilities;
    return `<div class="cat-seg" style="width:${pct}%; background:${meta.color}" title="${meta.label}: ${formatINR(amt)}"></div>`;
  }).join('');

  legend.innerHTML = entries.map(([cat, amt]) => {
    const pct = Math.round((amt / metrics.totalRealSpend) * 100);
    const meta = CATEGORY_META[cat] || CATEGORY_META.Utilities;
    return `
      <span class="legend-item">
        <span class="legend-dot" style="background:${meta.color}"></span>
        ${meta.label} (${pct}%)
      </span>
    `;
  }).join('');
}

function renderExpenseLedger(group) {
  const ledger = document.getElementById('expenseLedger');
  const query = document.getElementById('searchExpenseInput').value.trim().toLowerCase();
  const catFilter = document.getElementById('categoryFilter').value;

  const filtered = [...group.expenses].reverse().filter(exp => {
    const matchCat = catFilter === 'all' || exp.category === catFilter;
    const matchText = !query ||
      exp.title.toLowerCase().includes(query) ||
      exp.payer.toLowerCase().includes(query);
    return matchCat && matchText;
  });

  if (filtered.length === 0) {
    ledger.innerHTML = `<div class="empty-ledger">No matching expenses found. Click <strong>+ Log Expense</strong> above to add one.</div>`;
    return;
  }

  ledger.innerHTML = filtered.map(exp => {
    const meta = CATEGORY_META[exp.category] || CATEGORY_META.Utilities;
    const splitNames = exp.splitBetween || group.members;
    const perHead = splitNames.length > 0 ? exp.amount / splitNames.length : exp.amount;
    const splitSummary = splitNames.length === group.members.length
      ? 'Everyone'
      : splitNames.join(', ');

    return `
      <div class="expense-row">
        <div class="exp-left">
          <div class="exp-cat-icon">${meta.icon}</div>
          <div class="exp-meta">
            <h4>${escapeHtml(exp.title)}</h4>
            <p>Paid by <strong>${escapeHtml(exp.payer)}</strong> • Split: ${escapeHtml(splitSummary)} • ${exp.date || 'Today'}</p>
          </div>
        </div>

        <div class="exp-right">
          <div class="exp-amount-col">
            <strong>${formatINR(exp.amount)}</strong>
            <small>${formatINR(perHead)} / person</small>
          </div>
          <div class="row-actions">
            <button type="button" class="icon-act-btn edit" title="Edit Expense" onclick="openEditExpense('${exp.id}')">✎</button>
            <button type="button" class="icon-act-btn del" title="Delete Expense" onclick="deleteExpense('${exp.id}')">🗑</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================
// ACTIONS: GROUPS, MEMBERS, EXPENSES, SETTLEMENTS
// =========================================
window.switchGroup = function (id) {
  appState.activeGroupId = id;
  document.getElementById('searchExpenseInput').value = '';
  document.getElementById('categoryFilter').value = 'all';
  renderApp();
};

window.deleteGroup = function (id) {
  if (appState.groups.length <= 1) {
    showToast('Keep at least one active group.', true);
    return;
  }
  appState.groups = appState.groups.filter(g => g.id !== id);
  if (appState.activeGroupId === id) {
    appState.activeGroupId = appState.groups[0].id;
  }
  showToast('Group deleted.');
  renderApp();
};

window.removeMember = function (name) {
  const group = getActiveGroup();
  if (group.members.length <= 2) {
    showToast('A squad needs at least 2 members.', true);
    return;
  }
  const hasHistory = group.expenses.some(e => e.payer === name || (e.splitBetween && e.splitBetween.includes(name)));
  if (hasHistory) {
    showToast(`Cannot remove ${name} — they are linked to logged expenses.`, true);
    return;
  }
  group.members = group.members.filter(m => m !== name);
  showToast(`${name} removed from squad.`);
  renderApp();
};

window.recordSettlement = function (from, to, amount) {
  const group = getActiveGroup();
  const today = new Date().toLocaleDateString('en-IN', { month: 'short', day: '2-digit' });
  group.expenses.push({
    id: 'settle-' + Date.now(),
    title: `Settlement: ${from} paid ${to}`,
    amount,
    payer: from,
    category: 'Settlement',
    splitBetween: [to],
    date: today
  });

  renderApp();
  const updatedMetrics = calculateLedgerMetrics(group);
  if (updatedMetrics.transfers.length === 0) {
    launchCelebrationConfetti();
    showToast(`🎉 ${group.name} is now 100% settled!`);
  } else {
    showToast(`Recorded ${formatINR(amount)} paid by ${from} to ${to}.`);
  }
};

window.deleteExpense = function (id) {
  const group = getActiveGroup();
  group.expenses = group.expenses.filter(e => e.id !== id);
  showToast('Expense removed & balances recalculated.');
  renderApp();
};

// Expense Modal Helpers (Create & Edit)
function populateExpenseModalFields(existing = null) {
  const group = getActiveGroup();
  const payerSelect = document.getElementById('expPayer');
  const splitBox = document.getElementById('splitCheckboxes');

  payerSelect.innerHTML = group.members.map(m =>
    `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`
  ).join('');

  const activeSplits = existing ? existing.splitBetween : group.members;

  splitBox.innerHTML = group.members.map(m => {
    const isChecked = activeSplits.includes(m);
    return `
      <label class="split-chip ${isChecked ? 'checked' : ''}">
        <input type="checkbox" value="${escapeHtml(m)}" ${isChecked ? 'checked' : ''} />
        <span>${escapeHtml(m)}</span>
      </label>
    `;
  }).join('');

  splitBox.querySelectorAll('.split-chip input').forEach(cb => {
    cb.addEventListener('change', () => {
      cb.parentElement.classList.toggle('checked', cb.checked);
    });
  });

  if (existing) {
    document.getElementById('expenseModalEyebrow').textContent = 'EDIT TRANSACTION';
    document.getElementById('expenseModalTitle').textContent = 'Update Expense';
    document.getElementById('saveExpenseBtn').textContent = 'Update Expense';
    document.getElementById('editExpenseId').value = existing.id;
    document.getElementById('expTitle').value = existing.title;
    document.getElementById('expAmount').value = existing.amount;
    document.getElementById('expCategory').value = existing.category === 'Settlement' ? 'Utilities' : existing.category;
    payerSelect.value = existing.payer;
  } else {
    document.getElementById('expenseModalEyebrow').textContent = 'NEW TRANSACTION';
    document.getElementById('expenseModalTitle').textContent = 'Log an Expense';
    document.getElementById('saveExpenseBtn').textContent = 'Save Expense';
    document.getElementById('editExpenseId').value = '';
    document.getElementById('expenseForm').reset();
  }
}

window.openEditExpense = function (id) {
  const group = getActiveGroup();
  const exp = group.expenses.find(e => e.id === id);
  if (!exp) return;
  populateExpenseModalFields(exp);
  document.getElementById('expenseModal').classList.remove('hidden');
};

// =========================================
// EVENT LISTENERS
// =========================================
document.getElementById('addMemberForm').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('newMemberInput');
  const name = input.value.trim();
  const group = getActiveGroup();
  if (!name) return;
  if (group.members.some(m => m.toLowerCase() === name.toLowerCase())) {
    showToast(`${name} is already in this squad.`, true);
    return;
  }
  group.members.push(name);
  input.value = '';
  showToast(`${name} joined ${group.name}!`);
  renderApp();
});

document.getElementById('openExpenseModalBtn').addEventListener('click', () => {
  populateExpenseModalFields(null);
  document.getElementById('expenseModal').classList.remove('hidden');
});

document.getElementById('toggleAllSplitBtn').addEventListener('click', () => {
  const boxes = document.querySelectorAll('#splitCheckboxes input[type="checkbox"]');
  const allChecked = Array.from(boxes).every(b => b.checked);
  boxes.forEach(b => {
    b.checked = !allChecked;
    b.parentElement.classList.toggle('checked', b.checked);
  });
});

document.getElementById('expenseForm').addEventListener('submit', e => {
  e.preventDefault();
  const group = getActiveGroup();
  const editId = document.getElementById('editExpenseId').value;
  const title = document.getElementById('expTitle').value.trim();
  const amount = Number(document.getElementById('expAmount').value);
  const category = document.getElementById('expCategory').value;
  const payer = document.getElementById('expPayer').value;
  const splitBetween = Array.from(document.querySelectorAll('#splitCheckboxes input:checked')).map(i => i.value);

  if (!title || !(amount > 0)) {
    showToast('Enter a valid description and amount greater than ₹0.', true);
    return;
  }
  if (splitBetween.length === 0) {
    showToast('Select at least one person to split this expense with.', true);
    return;
  }

  const today = new Date().toLocaleDateString('en-IN', { month: 'short', day: '2-digit' });

  if (editId) {
    group.expenses = group.expenses.map(exp =>
      exp.id === editId ? { ...exp, title, amount, category, payer, splitBetween } : exp
    );
    showToast('Expense updated & settlements refreshed.');
  } else {
    group.expenses.push({
      id: 'exp-' + Date.now(),
      title,
      amount,
      payer,
      category,
      splitBetween,
      date: today
    });
    showToast(`Logged ${formatINR(amount)} for "${title}".`);
  }

  document.getElementById('expenseModal').classList.add('hidden');
  renderApp();
});

// New Group Modal
document.getElementById('openNewGroupBtn').addEventListener('click', () => {
  document.getElementById('groupForm').reset();
  document.getElementById('groupModal').classList.remove('hidden');
});

document.querySelectorAll('.emoji-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.emoji-opt').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedNewEmoji = btn.dataset.emoji;
  });
});

document.getElementById('groupForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('newGroupName').value.trim();
  const desc = document.getElementById('newGroupDesc').value.trim();
  const rawMembers = document.getElementById('initialMembersInput').value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const uniqueMembers = [...new Set(rawMembers)];
  if (uniqueMembers.length < 2) {
    showToast('Enter at least 2 unique member names separated by commas.', true);
    return;
  }

  const newGrp = {
    id: 'grp-' + Date.now(),
    name,
    icon: selectedNewEmoji,
    desc: desc || 'Squad shared expense ledger',
    members: uniqueMembers,
    expenses: []
  };

  appState.groups.unshift(newGrp);
  appState.activeGroupId = newGrp.id;
  document.getElementById('groupModal').classList.add('hidden');
  showToast(`Created group "${name}"!`);
  renderApp();
});

// Close Modals
document.querySelectorAll('.close-modal, [data-close]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
  backdrop.addEventListener('click', e => {
    if (e.target === backdrop) backdrop.classList.add('hidden');
  });
});

// Search & Filter
document.getElementById('searchExpenseInput').addEventListener('input', () => renderExpenseLedger(getActiveGroup()));
document.getElementById('categoryFilter').addEventListener('change', () => renderExpenseLedger(getActiveGroup()));

// Copy WhatsApp-Ready Settlement Summary
document.getElementById('copySummaryBtn').addEventListener('click', () => {
  const group = getActiveGroup();
  const m = calculateLedgerMetrics(group);
  const lines = [
    `*${group.icon} ${group.name} — HISAAB Summary*`,
    `Total Spend: ${formatINR(m.totalRealSpend)}`,
    ''
  ];

  if (m.transfers.length === 0) {
    lines.push('✅ Everyone is completely settled up!');
  } else {
    lines.push('*Optimal Settlement Plan:*');
    m.transfers.forEach(t => lines.push(`• ${t.from} pays ${t.to}: ${formatINR(t.amount)}`));
  }

  navigator.clipboard.writeText(lines.join('\n'))
    .then(() => showToast('📋 Copied settlement summary for WhatsApp!'))
    .catch(() => showToast('Could not access clipboard.', true));
});

// Restore Sample Data
document.getElementById('resetDemoBtn').addEventListener('click', () => {
  appState = getSeedData();
  showToast('Sample groups & expenses restored.');
  renderApp();
});

// Mouse Spotlight Tracking on Cards
document.addEventListener('mousemove', e => {
  document.querySelectorAll('.spotlight-card').forEach(card => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  });
});

// Confetti Burst When Squad Settles to ₹0
function launchCelebrationConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#10b981', '#f5c451', '#38bdf8', '#ffffff', '#34d399'];
  const pieces = Array.from({ length: 80 }, () => ({
    x: canvas.width / 2,
    y: canvas.height * 0.4,
    vx: (Math.random() - 0.5) * 15,
    vy: (Math.random() - 0.85) * 15,
    size: Math.random() * 6 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 1
  }));

  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    pieces.forEach(p => {
      if (p.life <= 0) return;
      alive = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.34;
      p.life -= 0.016;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.65);
    });
    if (alive) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  step();
}

// Initial Render
renderApp();