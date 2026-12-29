let state = loadState();
let confirmCallback = null;

const PAGE_META = {
  dashboard: ['Dashboard', 'Ringkasan kekayaan bersih, arus kas, dan portofolio'],
  transactions: ['Manajemen Transaksi', 'Catat, edit, dan pantau pemasukan serta pengeluaran'],
  budget: ['Anggaran & Alokasi Gaji', 'Pembagian gaji bulanan otomatis dengan validasi selisih'],
  investments: ['Manajemen Investasi', 'Portofolio Saham (IDX) dan Reksa Dana Syariah'],
  ocr: ['OCR Foto Investasi', 'Baca screenshot portofolio dengan Tesseract.js dan konfirmasi manual'],
  goals: ['Target Keuangan', 'Rencana dana darurat, tabungan, dan investasi hingga 2031'],
  reports: ['Laporan Keuangan', 'Filter periode dan ekspor data ke CSV'],
  profile: ['Profil Pemilik', 'Kelola identitas dan pengaturan privasi pemilik'],
  settings: ['Pengaturan & Penyimpanan', 'Kategori, saldo dasar, backup/restore JSON, dan reset']
};

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

function askConfirm(title, message, onOk) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMessage').textContent = message;
  confirmCallback = onOk;
  document.getElementById('confirmModal').classList.remove('hidden');
}

function navigateTo(pageKey) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === pageKey));
  const target = document.getElementById(`page-${pageKey}`);
  if (target) target.classList.add('active');
  const [title, sub] = PAGE_META[pageKey] || ['FAIFAN', ''];
  document.getElementById('pageTitle').textContent = title;
  document.getElementById('pageSubtitle').textContent = sub;
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarBackdrop').classList.remove('open');
  if (pageKey === 'reports') renderReports();
}

function renderAll() {
  saveState(state);
  const m = computeMetrics(state);
  const h = state.hideSensitive;

  document.title = `${state.siteName} — Personal Finance Management Dashboard`;
  document.getElementById('brandNameDisplay').textContent = state.siteName;
  document.getElementById('siteNameInput').value = state.siteName;

  // Owner UI
  document.getElementById('sidebarAvatar').src = state.owner.avatar || DEFAULT_AVATAR;
  document.getElementById('sidebarOwnerName').textContent = state.owner.name;
  document.getElementById('sidebarOwnerRole').textContent = state.owner.role;
  document.getElementById('sidebarOwnerPrivacy').textContent = state.owner.privateMode ? 'Mode Privat' : 'Publik';

  document.getElementById('profileAvatarPreview').src = state.owner.avatar || DEFAULT_AVATAR;
  document.getElementById('profileNameDisplay').textContent = state.owner.name;
  document.getElementById('profileRoleDisplay').textContent = state.owner.role;
  document.getElementById('profileBioDisplay').textContent = state.owner.bio;
  document.getElementById('profileContactBox').innerHTML = state.owner.privateMode
    ? '<div><strong>Privasi Aktif:</strong> Email, nomor kontak, dan lokasi disembunyikan dari tampilan publik.</div>'
    : `<div><strong>Email:</strong> ${escapeHtml(state.owner.email)}</div><div><strong>Kontak:</strong> ${escapeHtml(state.owner.phone)}</div><div><strong>Lokasi:</strong> ${escapeHtml(state.owner.location)}</div>`;

  // KPIs
  document.getElementById('kpiTotalAssets').textContent = formatIDR(m.totalAssets, h);
  document.getElementById('kpiCash').textContent = formatIDR(m.cashBalance, h);
  document.getElementById('kpiInvestments').textContent = formatIDR(m.totalInvestmentValue, h);
  const pnlPct = m.totalInvestmentCost ? ((m.totalInvestmentPnL / m.totalInvestmentCost) * 100).toFixed(1) : '0.0';
  document.getElementById('kpiInvPnL').textContent = `P&L: ${formatIDR(m.totalInvestmentPnL, h)} (${pnlPct}%)`;
  document.getElementById('kpiEmergency').textContent = formatIDR(m.emergencyFund, h);
  document.getElementById('kpiSavings').textContent = formatIDR(m.savingsFund, h);

  const mainGoal = state.goals[0];
  if (mainGoal) {
    const pct = Math.min(100, Math.round((Number(mainGoal.currentAmount || 0) / Math.max(1, Number(mainGoal.targetAmount || 1))) * 100));
    document.getElementById('kpiMainGoal').textContent = `${pct}%`;
    document.getElementById('kpiMainGoalLabel').textContent = mainGoal.name;
  }

  renderCategories();
  renderDashboardLists(h);
  renderTransactions(h);
  renderBudget(h);
  renderInvestments(h);
  renderGoals(h);
  renderCharts(state, m);
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderCategories() {
  const select = document.getElementById('txCategory');
  const current = select.value;
  select.innerHTML = state.categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (state.categories.includes(current)) select.value = current;

  const chips = document.getElementById('categoryChips');
  chips.innerHTML = state.categories.map(c => `
    <span class="chip">${escapeHtml(c)} <button type="button" data-del-cat="${escapeHtml(c)}" title="Hapus">&times;</button></span>
  `).join('');
}

function renderDashboardLists(h) {
  const goalsEl = document.getElementById('dashboardGoalsList');
  goalsEl.innerHTML = state.goals.map(g => {
    const pct = Math.min(100, Math.round((Number(g.currentAmount || 0) / Math.max(1, Number(g.targetAmount || 1))) * 100));
    return `
      <div class="goal-item">
        <div class="card-header" style="margin-bottom:4px">
          <strong>${escapeHtml(g.name)}</strong>
          <span class="badge">${pct}%</span>
        </div>
        <div class="muted">${formatIDR(g.currentAmount, h)} / ${formatIDR(g.targetAmount, h)} (${g.targetYear})</div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('') || '<p class="muted">Belum ada target keuangan.</p>';

  const txBody = document.getElementById('dashboardTxBody');
  const recent = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  txBody.innerHTML = recent.map(t => `
    <tr>
      <td>${escapeHtml(t.date)}</td>
      <td>${escapeHtml(t.category)}</td>
      <td>${escapeHtml(t.note || '-')}</td>
      <td class="right ${t.type === 'income' ? 'pill-income' : 'pill-expense'}">${t.type === 'income' ? '+' : '-'}${formatIDR(t.amount, h)}</td>
    </tr>
  `).join('') || '<tr><td colspan="4" class="muted">Belum ada transaksi.</td></tr>';
}

function renderTransactions(h) {
  const filterType = document.getElementById('txFilterType').value;
  const filterMonth = document.getElementById('txFilterMonth').value;
  const list = state.transactions
    .filter(t => filterType === 'all' || t.type === filterType)
    .filter(t => !filterMonth || (t.date || '').startsWith(filterMonth))
    .sort((a, b) => b.date.localeCompare(a.date));

  document.getElementById('txTableBody').innerHTML = list.map(t => `
    <tr>
      <td>${escapeHtml(t.date)}</td>
      <td><span class="${t.type === 'income' ? 'pill-income' : 'pill-expense'}">${t.type === 'income' ? 'Masuk' : 'Keluar'}</span></td>
      <td>${escapeHtml(t.category)}</td>
      <td>${escapeHtml(t.note || '-')}</td>
      <td class="right">${formatIDR(t.amount, h)}</td>
      <td class="right">
        <button class="btn btn-ghost btn-sm" data-edit-tx="${t.id}">Edit</button>
        <button class="btn btn-ghost btn-sm" style="color:var(--danger)" data-del-tx="${t.id}">Hapus</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="muted">Tidak ada transaksi sesuai filter.</td></tr>';
}

function renderBudget(h) {
  const refIncome = Number(state.budget.referenceIncome || 0);
  document.getElementById('budgetIncomeInput').value = refIncome;

  const totalPct = state.budget.allocations.reduce((s, a) => s + Number(a.percent || 0), 0);
  const totalAmt = state.budget.allocations.reduce((s, a) => s + (refIncome * Number(a.percent || 0)) / 100, 0);
  const diff = totalAmt - refIncome;

  const banner = document.getElementById('budgetStatusBanner');
  if (Math.abs(diff) < 1) {
    banner.className = 'alert-banner alert-ok';
    banner.textContent = `Seimbang (100%): Total alokasi ${formatIDR(totalAmt, h)} sesuai pemasukan acuan.`;
  } else if (diff > 0) {
    banner.className = 'alert-banner alert-warn';
    banner.textContent = `Melebihi pemasukan (${totalPct.toFixed(1)}%): Surplus/kelebihan ${formatIDR(diff, h)}.`;
  } else {
    banner.className = 'alert-banner alert-warn';
    banner.textContent = `Kurang dari pemasukan (${totalPct.toFixed(1)}%): Sisa belum teralokasi ${formatIDR(Math.abs(diff), h)}.`;
  }

  document.getElementById('budgetTableBody').innerHTML = state.budget.allocations.map((a, idx) => {
    const amt = (refIncome * Number(a.percent || 0)) / 100;
    return `
      <tr>
        <td><strong>${escapeHtml(a.label)}</strong></td>
        <td style="width:130px"><input type="number" min="0" max="200" step="0.5" data-budget-idx="${idx}" value="${a.percent}" /></td>
        <td>${formatIDR(amt, h)}</td>
        <td style="width:220px">
          <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, a.percent)}%"></div></div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderInvestments(h) {
  const stocks = state.investments.stocks;
  let stockTotalVal = 0;
  document.getElementById('stocksTableBody').innerHTML = stocks.map(s => {
    const cost = s.lots * 100 * s.buyPrice;
    const val = s.lots * 100 * s.currentPrice;
    stockTotalVal += val;
    const pnl = val - cost;
    const pct = cost ? ((pnl / cost) * 100).toFixed(2) : '0.00';
    return `
      <tr>
        <td><strong>${escapeHtml(s.ticker)}</strong><div class="muted">${escapeHtml(s.company)}</div></td>
        <td class="right">${s.lots}</td>
        <td class="right">${formatIDR(s.buyPrice, h)} / ${formatIDR(s.currentPrice, h)}</td>
        <td class="right">${formatIDR(cost, h)}</td>
        <td class="right">${formatIDR(val, h)}</td>
        <td class="right"><span class="${pnl >= 0 ? 'pill-income' : 'pill-expense'}">${pnl >= 0 ? '+' : ''}${pct}%</span></td>
        <td class="right">
          <button class="btn btn-ghost btn-sm" data-edit-stock="${s.id}">Edit</button>
          <button class="btn btn-ghost btn-sm" style="color:var(--danger)" data-del-stock="${s.id}">Hapus</button>
        </td>
      </tr>
    `;
  }).join('');
  document.getElementById('stockSummaryBadge').textContent = `Total: ${formatIDR(stockTotalVal, h)}`;

  const mutuals = state.investments.mutuals;
  let mutualTotalVal = 0;
  document.getElementById('mutualsTableBody').innerHTML = mutuals.map(m => {
    const cost = m.units * m.buyNav;
    const val = m.units * m.currentNav;
    mutualTotalVal += val;
    const pnl = val - cost;
    return `
      <tr>
        <td><strong>${escapeHtml(m.name)}</strong></td>
        <td class="right">${Number(m.units).toLocaleString('id-ID')}</td>
        <td class="right">${formatIDR(cost, h)}</td>
        <td class="right">${formatIDR(val, h)}</td>
        <td class="right"><span class="${pnl >= 0 ? 'pill-income' : 'pill-expense'}">${formatIDR(pnl, h)}</span></td>
        <td class="right">
          <button class="btn btn-ghost btn-sm" data-edit-mutual="${m.id}">Edit</button>
          <button class="btn btn-ghost btn-sm" style="color:var(--danger)" data-del-mutual="${m.id}">Hapus</button>
        </td>
      </tr>
    `;
  }).join('');
  document.getElementById('mutualSummaryBadge').textContent = `Total: ${formatIDR(mutualTotalVal, h)}`;
}

function renderGoals(h) {
  document.getElementById('goalsCardsList').innerHTML = state.goals.map(g => {
    const pct = Math.min(100, Math.round((Number(g.currentAmount || 0) / Math.max(1, Number(g.targetAmount || 1))) * 100));
    const rem = Math.max(0, Number(g.targetAmount || 0) - Number(g.currentAmount || 0));
    const months = g.monthlyContribution > 0 ? Math.ceil(rem / g.monthlyContribution) : null;
    const eta = rem === 0 ? 'Tercapai' : months ? `~${months} bulan` : 'Atur setoran';
    return `
      <div class="goal-item">
        <span class="badge">${escapeHtml(g.category)} · ${g.targetYear}</span>
        <h4 style="margin:8px 0 4px">${escapeHtml(g.name)}</h4>
        <div class="muted">Terkumpul: ${formatIDR(g.currentAmount, h)}</div>
        <div class="muted">Target: ${formatIDR(g.targetAmount, h)}</div>
        <div class="muted">Sisa: ${formatIDR(rem, h)} · Est: ${eta}</div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div style="margin-top:10px;display:flex;gap:6px">
          <button class="btn btn-outline btn-sm" data-edit-goal="${g.id}">Edit</button>
          <button class="btn btn-ghost btn-sm" style="color:var(--danger)" data-del-goal="${g.id}">Hapus</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderReports() {
  const m = computeMetrics(state);
  const h = state.hideSensitive;
  const type = document.getElementById('reportTypeSelect').value;
  const month = document.getElementById('reportMonthFilter').value;

  document.getElementById('reportSummaryGrid').innerHTML = `
    <div class="card kpi-card"><div class="kpi-label">Total Aset</div><div class="kpi-value">${formatIDR(m.totalAssets, h)}</div></div>
    <div class="card kpi-card"><div class="kpi-label">Pemasukan Tercatat</div><div class="kpi-value">${formatIDR(m.txIncome, h)}</div></div>
    <div class="card kpi-card"><div class="kpi-label">Pengeluaran Tercatat</div><div class="kpi-value">${formatIDR(m.txExpense, h)}</div></div>
    <div class="card kpi-card"><div class="kpi-label">P&amp;L Investasi</div><div class="kpi-value">${formatIDR(m.totalInvestmentPnL, h)}</div></div>
  `;

  const thead = document.getElementById('reportTableHead');
  const tbody = document.getElementById('reportTableBody');

  if (type === 'stocks') {
    thead.innerHTML = '<tr><th>Kode</th><th>Emiten</th><th>Lot</th><th>Modal</th><th>Nilai Kini</th></tr>';
    tbody.innerHTML = state.investments.stocks.map(s => `<tr><td>${s.ticker}</td><td>${escapeHtml(s.company)}</td><td>${s.lots}</td><td>${formatIDR(s.lots*100*s.buyPrice, h)}</td><td>${formatIDR(s.lots*100*s.currentPrice, h)}</td></tr>`).join('');
  } else if (type === 'mutuals') {
    thead.innerHTML = '<tr><th>Produk</th><th>Unit</th><th>Modal</th><th>Nilai Kini</th></tr>';
    tbody.innerHTML = state.investments.mutuals.map(x => `<tr><td>${escapeHtml(x.name)}</td><td>${x.units}</td><td>${formatIDR(x.units*x.buyNav, h)}</td><td>${formatIDR(x.units*x.currentNav, h)}</td></tr>`).join('');
  } else if (type === 'goals') {
    thead.innerHTML = '<tr><th>Target</th><th>Kategori</th><th>Tahun</th><th>Terkumpul</th><th>Target</th></tr>';
    tbody.innerHTML = state.goals.map(g => `<tr><td>${escapeHtml(g.name)}</td><td>${g.category}</td><td>${g.targetYear}</td><td>${formatIDR(g.currentAmount, h)}</td><td>${formatIDR(g.targetAmount, h)}</td></tr>`).join('');
  } else {
    const rows = state.transactions.filter(t => !month || (t.date || '').startsWith(month));
    thead.innerHTML = '<tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Catatan</th><th>Nominal</th></tr>';
    tbody.innerHTML = rows.map(t => `<tr><td>${t.date}</td><td>${t.type}</td><td>${escapeHtml(t.category)}</td><td>${escapeHtml(t.note || '')}</td><td>${formatIDR(t.amount, h)}</td></tr>`).join('');
  }
}

function exportCsv() {
  const rows = [['Tanggal', 'Jenis', 'Kategori', 'Catatan', 'Nominal']];
  state.transactions.forEach(t => rows.push([t.date, t.type, t.category, t.note || '', t.amount]));
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `faifan-laporan-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  showToast('Laporan CSV berhasil diunduh');
}

function exportJsonBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `faifan-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  showToast('Backup JSON berhasil diunduh');
}

function bindEvents() {
  // Navigation
  document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => navigateTo(btn.dataset.page)));
  document.querySelectorAll('[data-goto]').forEach(btn => btn.addEventListener('click', () => navigateTo(btn.dataset.goto)));
  document.getElementById('openSidebarBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarBackdrop').classList.add('open');
  });
  document.getElementById('closeSidebarBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');
  });
  document.getElementById('sidebarBackdrop').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');
  });

  document.getElementById('hideSensitiveBtn').addEventListener('click', () => {
    state.hideSensitive = !state.hideSensitive;
    renderAll();
  });
  document.getElementById('quickAddTxBtn').addEventListener('click', () => navigateTo('transactions'));
  document.getElementById('quickBackupBtn').addEventListener('click', exportJsonBackup);

  // Confirm modal
  document.getElementById('confirmCancelBtn').addEventListener('click', () => document.getElementById('confirmModal').classList.add('hidden'));
  document.getElementById('confirmOkBtn').addEventListener('click', () => {
    document.getElementById('confirmModal').classList.add('hidden');
    if (confirmCallback) confirmCallback();
    confirmCallback = null;
  });

  // Transactions
  document.getElementById('txDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('txForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('txId').value || `tx-${Date.now()}`;
    const entry = {
      id,
      type: document.getElementById('txType').value,
      date: document.getElementById('txDate').value,
      category: document.getElementById('txCategory').value,
      amount: Number(document.getElementById('txAmount').value || 0),
      note: document.getElementById('txNote').value.trim()
    };
    const idx = state.transactions.findIndex(t => t.id === id);
    if (idx >= 0) state.transactions[idx] = entry;
    else state.transactions.unshift(entry);
    e.target.reset();
    document.getElementById('txId').value = '';
    document.getElementById('txDate').value = new Date().toISOString().slice(0, 10);
    document.getElementById('txFormTitle').textContent = 'Tambah Transaksi';
    document.getElementById('cancelTxEditBtn').classList.add('hidden');
    renderAll();
    showToast('Transaksi tersimpan');
  });

  document.getElementById('cancelTxEditBtn').addEventListener('click', () => {
    document.getElementById('txForm').reset();
    document.getElementById('txId').value = '';
    document.getElementById('txFormTitle').textContent = 'Tambah Transaksi';
    document.getElementById('cancelTxEditBtn').classList.add('hidden');
  });

  document.getElementById('txTableBody').addEventListener('click', e => {
    const editId = e.target.dataset.editTx;
    const delId = e.target.dataset.delTx;
    if (editId) {
      const t = state.transactions.find(x => x.id === editId);
      if (!t) return;
      document.getElementById('txId').value = t.id;
      document.getElementById('txType').value = t.type;
      document.getElementById('txDate').value = t.date;
      document.getElementById('txCategory').value = t.category;
      document.getElementById('txAmount').value = t.amount;
      document.getElementById('txNote').value = t.note || '';
      document.getElementById('txFormTitle').textContent = 'Edit Transaksi';
      document.getElementById('cancelTxEditBtn').classList.remove('hidden');
    }
    if (delId) {
      askConfirm('Hapus Transaksi', 'Yakin ingin menghapus transaksi ini?', () => {
        state.transactions = state.transactions.filter(x => x.id !== delId);
        renderAll();
        showToast('Transaksi dihapus');
      });
    }
  });
  document.getElementById('txFilterType').addEventListener('change', () => renderTransactions(state.hideSensitive));
  document.getElementById('txFilterMonth').addEventListener('change', () => renderTransactions(state.hideSensitive));

  // Budget
  document.getElementById('budgetTableBody').addEventListener('input', e => {
    const idx = e.target.dataset.budgetIdx;
    if (idx !== undefined) {
      state.budget.allocations[idx].percent = Number(e.target.value || 0);
      renderBudget(state.hideSensitive);
    }
  });
  document.getElementById('saveBudgetBtn').addEventListener('click', () => {
    state.budget.referenceIncome = Number(document.getElementById('budgetIncomeInput').value || 0);
    saveState(state);
    renderBudget(state.hideSensitive);
    showToast('Anggaran bulanan disimpan');
  });

  // Investments tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.inv-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`inv-tab-${btn.dataset.invTab}`).classList.add('active');
    });
  });

  document.getElementById('stockForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('stockId').value || `st-${Date.now()}`;
    const item = {
      id,
      ticker: document.getElementById('stockTicker').value.trim().toUpperCase(),
      company: document.getElementById('stockCompany').value.trim(),
      lots: Number(document.getElementById('stockLots').value || 0),
      buyPrice: Number(document.getElementById('stockBuyPrice').value || 0),
      currentPrice: Number(document.getElementById('stockCurrentPrice').value || 0),
      buyDate: document.getElementById('stockBuyDate').value || new Date().toISOString().slice(0, 10),
      note: document.getElementById('stockNote').value.trim()
    };
    const idx = state.investments.stocks.findIndex(x => x.id === id);
    if (idx >= 0) state.investments.stocks[idx] = item;
    else state.investments.stocks.push(item);
    e.target.reset();
    document.getElementById('stockId').value = '';
    renderAll();
    showToast('Data saham disimpan');
  });

  document.getElementById('stocksTableBody').addEventListener('click', e => {
    const editId = e.target.dataset.editStock;
    const delId = e.target.dataset.delStock;
    if (editId) {
      const s = state.investments.stocks.find(x => x.id === editId);
      if (!s) return;
      document.getElementById('stockId').value = s.id;
      document.getElementById('stockTicker').value = s.ticker;
      document.getElementById('stockCompany').value = s.company;
      document.getElementById('stockLots').value = s.lots;
      document.getElementById('stockBuyPrice').value = s.buyPrice;
      document.getElementById('stockCurrentPrice').value = s.currentPrice;
      document.getElementById('stockBuyDate').value = s.buyDate || '';
      document.getElementById('stockNote').value = s.note || '';
    }
    if (delId) {
      askConfirm('Hapus Saham', 'Hapus emiten ini dari portofolio?', () => {
        state.investments.stocks = state.investments.stocks.filter(x => x.id !== delId);
        renderAll();
      });
    }
  });

  document.getElementById('mutualForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('mutualId').value || `mf-${Date.now()}`;
    const item = {
      id,
      name: document.getElementById('mutualName').value.trim(),
      units: Number(document.getElementById('mutualUnits').value || 0),
      buyNav: Number(document.getElementById('mutualBuyNav').value || 0),
      currentNav: Number(document.getElementById('mutualCurrentNav').value || 0)
    };
    const idx = state.investments.mutuals.findIndex(x => x.id === id);
    if (idx >= 0) state.investments.mutuals[idx] = item;
    else state.investments.mutuals.push(item);
    e.target.reset();
    document.getElementById('mutualId').value = '';
    renderAll();
    showToast('Data reksa dana disimpan');
  });

  document.getElementById('mutualsTableBody').addEventListener('click', e => {
    const editId = e.target.dataset.editMutual;
    const delId = e.target.dataset.delMutual;
    if (editId) {
      const m = state.investments.mutuals.find(x => x.id === editId);
      if (!m) return;
      document.getElementById('mutualId').value = m.id;
      document.getElementById('mutualName').value = m.name;
      document.getElementById('mutualUnits').value = m.units;
      document.getElementById('mutualBuyNav').value = m.buyNav;
      document.getElementById('mutualCurrentNav').value = m.currentNav;
    }
    if (delId) {
      askConfirm('Hapus Reksa Dana', 'Hapus produk reksa dana ini?', () => {
        state.investments.mutuals = state.investments.mutuals.filter(x => x.id !== delId);
        renderAll();
      });
    }
  });

  // OCR (Tesseract.js)
  let ocrFile = null;
  document.getElementById('ocrFileInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    ocrFile = file;
    const img = document.getElementById('ocrPreviewImg');
    img.src = URL.createObjectURL(file);
    img.classList.remove('hidden');
    document.getElementById('runOcrBtn').disabled = false;
  });

  document.getElementById('runOcrBtn').addEventListener('click', async () => {
    if (!ocrFile || !window.Tesseract) return;
    const prog = document.getElementById('ocrProgressText');
    prog.textContent = 'Memproses OCR...';
    try {
      const res = await Tesseract.recognize(ocrFile, 'eng', {
        logger: m => { if (m.status === 'recognizing text') prog.textContent = `OCR: ${Math.round((m.progress || 0) * 100)}%`; }
      });
      const text = res.data.text || '';
      document.getElementById('ocrRawText').value = text;
      const tickers = [...new Set((text.match(/\b[A-Z]{4}\b/g) || []))];
      const list = document.getElementById('ocrDetectedList');
      if (tickers.length) {
        list.innerHTML = tickers.map(t => `<button type="button" class="btn btn-outline btn-sm" data-pick-ticker="${t}">Pilih ${t}</button>`).join(' ');
        document.getElementById('ocrTicker').value = tickers[0];
      } else {
        list.innerHTML = '<p class="muted">Kode 4-huruf tidak otomatis terdeteksi. Silakan isi manual di bawah.</p>';
      }
      prog.textContent = 'Selesai — periksa & konfirmasi';
    } catch {
      prog.textContent = 'Gagal membaca gambar.';
    }
  });

  document.getElementById('ocrDetectedList').addEventListener('click', e => {
    if (e.target.dataset.pickTicker) document.getElementById('ocrTicker').value = e.target.dataset.pickTicker;
  });

  document.getElementById('ocrConfirmForm').addEventListener('submit', e => {
    e.preventDefault();
    const ticker = document.getElementById('ocrTicker').value.trim().toUpperCase();
    if (!ticker) return showToast('Masukkan kode saham terlebih dahulu');
    state.investments.stocks.push({
      id: `st-${Date.now()}`,
      ticker,
      company: `Emiten ${ticker} (OCR)`,
      lots: Number(document.getElementById('ocrLots').value || 1),
      buyPrice: Number(document.getElementById('ocrBuyPrice').value || 0),
      currentPrice: Number(document.getElementById('ocrCurrentPrice').value || 0),
      buyDate: new Date().toISOString().slice(0, 10),
      note: 'Dikonfirmasi dari OCR'
    });
    renderAll();
    showToast(`${ticker} ditambahkan ke portofolio saham`);
  });

  // Goals
  document.getElementById('goalForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = document.getElementById('goalId').value || `g-${Date.now()}`;
    const goal = {
      id,
      name: document.getElementById('goalName').value.trim(),
      category: document.getElementById('goalCategory').value,
      targetYear: Number(document.getElementById('goalTargetYear').value || 2031),
      targetAmount: Number(document.getElementById('goalTargetAmount').value || 0),
      currentAmount: Number(document.getElementById('goalCurrentAmount').value || 0),
      monthlyContribution: Number(document.getElementById('goalMonthlyContribution').value || 0)
    };
    const idx = state.goals.findIndex(x => x.id === id);
    if (idx >= 0) state.goals[idx] = goal;
    else state.goals.push(goal);
    e.target.reset();
    document.getElementById('goalId').value = '';
    renderAll();
    showToast('Target keuangan disimpan');
  });

  document.getElementById('goalsCardsList').addEventListener('click', e => {
    const editId = e.target.dataset.editGoal;
    const delId = e.target.dataset.delGoal;
    if (editId) {
      const g = state.goals.find(x => x.id === editId);
      if (!g) return;
      document.getElementById('goalId').value = g.id;
      document.getElementById('goalName').value = g.name;
      document.getElementById('goalCategory').value = g.category;
      document.getElementById('goalTargetYear').value = g.targetYear;
      document.getElementById('goalTargetAmount').value = g.targetAmount;
      document.getElementById('goalCurrentAmount').value = g.currentAmount;
      document.getElementById('goalMonthlyContribution').value = g.monthlyContribution;
    }
    if (delId) {
      askConfirm('Hapus Target', 'Hapus target keuangan ini?', () => {
        state.goals = state.goals.filter(x => x.id !== delId);
        renderAll();
      });
    }
  });

  // Reports
  document.getElementById('reportTypeSelect').addEventListener('change', renderReports);
  document.getElementById('reportMonthFilter').addEventListener('change', renderReports);
  document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);

  // Profile
  document.getElementById('profileName').value = state.owner.name;
  document.getElementById('profileRole').value = state.owner.role;
  document.getElementById('profileBio').value = state.owner.bio;
  document.getElementById('profileEmail').value = state.owner.email;
  document.getElementById('profilePhone').value = state.owner.phone;
  document.getElementById('profileLocation').value = state.owner.location;
  document.getElementById('profilePrivateToggle').checked = state.owner.privateMode;

  document.getElementById('profileAvatarFile').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { state.owner.avatar = reader.result; renderAll(); };
    reader.readAsDataURL(file);
  });

  document.getElementById('profileForm').addEventListener('submit', e => {
    e.preventDefault();
    state.owner.name = document.getElementById('profileName').value.trim() || 'Faisal Sudirjo';
    state.owner.role = document.getElementById('profileRole').value.trim();
    state.owner.bio = document.getElementById('profileBio').value.trim();
    state.owner.email = document.getElementById('profileEmail').value.trim();
    state.owner.phone = document.getElementById('profilePhone').value.trim();
    state.owner.location = document.getElementById('profileLocation').value.trim();
    state.owner.privateMode = document.getElementById('profilePrivateToggle').checked;
    renderAll();
    showToast('Profil pemilik disimpan');
  });

  // Settings
  document.getElementById('openingCashInput').value = state.balances.openingCash;
  document.getElementById('emergencyFundInput').value = state.balances.emergencyFund;
  document.getElementById('savingsFundInput').value = state.balances.savingsFund;

  document.getElementById('settingsBalancesForm').addEventListener('submit', e => {
    e.preventDefault();
    state.siteName = document.getElementById('siteNameInput').value.trim() || 'FAIFAN';
    state.balances.openingCash = Number(document.getElementById('openingCashInput').value || 0);
    state.balances.emergencyFund = Number(document.getElementById('emergencyFundInput').value || 0);
    state.balances.savingsFund = Number(document.getElementById('savingsFundInput').value || 0);
    renderAll();
    showToast('Pengaturan & saldo dasar disimpan');
  });

  document.getElementById('addCategoryBtn').addEventListener('click', () => {
    const val = document.getElementById('newCategoryInput').value.trim();
    if (!val || state.categories.includes(val)) return;
    state.categories.push(val);
    document.getElementById('newCategoryInput').value = '';
    renderAll();
  });

  document.getElementById('categoryChips').addEventListener('click', e => {
    const cat = e.target.dataset.delCat;
    if (!cat) return;
    askConfirm('Hapus Kategori', `Hapus kategori "${cat}"?`, () => {
      state.categories = state.categories.filter(c => c !== cat);
      renderAll();
    });
  });

  document.getElementById('exportJsonBtn').addEventListener('click', exportJsonBackup);
  document.getElementById('importJsonInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        state = { ...createDefaultState(), ...parsed };
        renderAll();
        showToast('Backup JSON berhasil dipulihkan');
      } catch {
        showToast('File JSON tidak valid');
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('resetDataBtn').addEventListener('click', () => {
    askConfirm('Reset Semua Data', 'Seluruh perubahan akan dikembalikan ke data awal. Lanjutkan?', () => {
      state = createDefaultState();
      localStorage.removeItem(STORAGE_KEY);
      renderAll();
      showToast('Data berhasil direset');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  renderAll();
});
