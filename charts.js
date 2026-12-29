let cashflowChart, assetGrowthChart, allocationChart, goalsChart;

function renderCharts(state, metrics) {
  const hidden = state.hideSensitive;

  // 1. Cashflow by month
  const monthMap = {};
  state.transactions.forEach(t => {
    const m = (t.date || '').slice(0, 7) || '2026-12';
    if (!monthMap[m]) monthMap[m] = { income: 0, expense: 0 };
    if (t.type === 'income') monthMap[m].income += Number(t.amount || 0);
    else monthMap[m].expense += Number(t.amount || 0);
  });
  const labels = Object.keys(monthMap).sort();
  if (!labels.length) labels.push('2026-12');

  const cfCtx = document.getElementById('cashflowChart');
  if (cashflowChart) cashflowChart.destroy();
  cashflowChart = new Chart(cfCtx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Pemasukan', data: labels.map(l => monthMap[l]?.income || 0), backgroundColor: '#059669', borderRadius: 6 },
        { label: 'Pengeluaran', data: labels.map(l => monthMap[l]?.expense || 0), backgroundColor: '#94a3b8', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom' }, tooltip: { enabled: !hidden } },
      scales: { y: { ticks: { display: !hidden } } }
    }
  });

  // 2. Asset Growth Projection 2026-2031
  const years = ['2026', '2027', '2028', '2029', '2030', '2031'];
  const annualContrib = state.goals.reduce((s, g) => s + Number(g.monthlyContribution || 0) * 12, 0) || 24000000;
  const growthRate = 0.09;
  const proj = [];
  let cur = metrics.totalAssets;
  for (let i = 0; i < years.length; i++) {
    proj.push(Math.round(cur));
    cur = cur * (1 + growthRate) + annualContrib;
  }

  const agCtx = document.getElementById('assetGrowthChart');
  if (assetGrowthChart) assetGrowthChart.destroy();
  assetGrowthChart = new Chart(agCtx, {
    type: 'line',
    data: {
      labels: years,
      datasets: [{
        label: 'Estimasi Aset',
        data: proj,
        borderColor: '#047857',
        backgroundColor: 'rgba(16, 185, 129, 0.16)',
        fill: true,
        tension: 0.35
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom' }, tooltip: { enabled: !hidden } },
      scales: { y: { ticks: { display: !hidden } } }
    }
  });

  // 3. Allocation Doughnut
  const alCtx = document.getElementById('allocationChart');
  if (allocationChart) allocationChart.destroy();
  allocationChart = new Chart(alCtx, {
    type: 'doughnut',
    data: {
      labels: ['Tunai', 'Dana Darurat', 'Tabungan', 'Saham', 'Reksa Dana'],
      datasets: [{
        data: [
          Math.max(0, metrics.cashBalance),
          metrics.emergencyFund,
          metrics.savingsFund,
          metrics.stockValue,
          metrics.mutualValue
        ],
        backgroundColor: ['#064e3b', '#059669', '#34d399', '#0f766e', '#a7f3d0']
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom' }, tooltip: { enabled: !hidden } }
    }
  });

  // 4. Goals Bar
  const gCtx = document.getElementById('goalsChart');
  if (gCtx) {
    if (goalsChart) goalsChart.destroy();
    goalsChart = new Chart(gCtx, {
      type: 'bar',
      data: {
        labels: state.goals.map(g => g.name),
        datasets: [
          { label: 'Terkumpul', data: state.goals.map(g => g.currentAmount), backgroundColor: '#059669' },
          { label: 'Target', data: state.goals.map(g => g.targetAmount), backgroundColor: '#cbd5e1' }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom' }, tooltip: { enabled: !hidden } }
      }
    });
  }
}
