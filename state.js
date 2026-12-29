const STORAGE_KEY = 'faifan_state_v1';

const DEFAULT_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">' +
      '<rect width="160" height="160" rx="80" fill="#047857"/>' +
      '<circle cx="80" cy="60" r="28" fill="#d1fae5"/>' +
      '<path d="M28 144c6-28 28-44 52-44s46 16 52 44" fill="#d1fae5"/>' +
      '</svg>'
  );

function createDefaultState() {
  return {
    siteName: 'FAIFAN',
    hideSensitive: false,
    owner: {
      name: 'Faisal Sudirjo',
      role: 'Investor & Financial Planner',
      bio: 'Pengelola keuangan pribadi dan portofolio jangka panjang menuju kemandirian finansial 2031.',
      email: 'faisal@faifan.local',
      phone: '+62 812-0000-0000',
      location: 'Bandung, Indonesia',
      avatar: DEFAULT_AVATAR,
      privateMode: true
    },
    balances: {
      openingCash: 15000000,
      emergencyFund: 45000000,
      savingsFund: 35000000
    },
    categories: [
      'Gaji', 'Bonus', 'Dividen', 'Kebutuhan Pribadi', 'Keluarga',
      'Tabungan', 'Dana Darurat', 'Saham', 'Reksa Dana', 'Lainnya'
    ],
    transactions: [
      { id: 'tx-1', type: 'income', date: '2026-12-01', category: 'Gaji', amount: 18000000, note: 'Gaji bulanan Desember' },
      { id: 'tx-2', type: 'expense', date: '2026-12-03', category: 'Keluarga', amount: 4500000, note: 'Kebutuhan rumah tangga' },
      { id: 'tx-3', type: 'expense', date: '2026-12-05', category: 'Kebutuhan Pribadi', amount: 1800000, note: 'Transportasi & makan' },
      { id: 'tx-4', type: 'income', date: '2026-12-10', category: 'Dividen', amount: 950000, note: 'Dividen interim saham' }
    ],
    budget: {
      referenceIncome: 18000000,
      allocations: [
        { key: 'personal', label: 'Kebutuhan pribadi', percent: 20 },
        { key: 'family', label: 'Keluarga', percent: 20 },
        { key: 'savings', label: 'Tabungan', percent: 15 },
        { key: 'emergency', label: 'Dana darurat', percent: 10 },
        { key: 'stocks', label: 'Saham', percent: 15 },
        { key: 'mutuals', label: 'Reksa dana', percent: 10 },
        { key: 'other', label: 'Kebutuhan lainnya', percent: 10 }
      ]
    },
    investments: {
      stocks: [
        { id: 'st-1', ticker: 'SIDO', company: 'PT Industri Jamu dan Farmasi Sido Muncul Tbk', lots: 100, buyPrice: 540, currentPrice: 590, buyDate: '2026-03-15', note: 'Dividen yield' },
        { id: 'st-2', ticker: 'MPMX', company: 'PT Mitra Pinasthika Mustika Tbk', lots: 50, buyPrice: 1020, currentPrice: 1080, buyDate: '2026-05-10', note: 'Value play' },
        { id: 'st-3', ticker: 'TAPG', company: 'PT Triputra Agro Persada Tbk', lots: 80, buyPrice: 680, currentPrice: 745, buyDate: '2026-07-22', note: 'Komoditas CPO' },
        { id: 'st-4', ticker: 'SMSM', company: 'PT Selamat Sempurna Tbk', lots: 60, buyPrice: 1850, currentPrice: 1960, buyDate: '2026-08-19', note: 'Suku cadang otomotif' }
      ],
      mutuals: [
        { id: 'mf-1', name: 'Sucorinvest Sharia Money Market Fund', units: 12000, buyNav: 1050, currentNav: 1115 },
        { id: 'mf-2', name: 'Sucorinvest Sharia Sukuk Fund Kelas A', units: 8500, buyNav: 1120, currentNav: 1190 }
      ]
    },
    goals: [
      { id: 'g-1', name: 'Dana Darurat 6 Bulan', category: 'Dana Darurat', targetYear: 2027, targetAmount: 60000000, currentAmount: 45000000, monthlyContribution: 2000000 },
      { id: 'g-2', name: 'Portofolio Saham Dividen', category: 'Saham', targetYear: 2031, targetAmount: 250000000, currentAmount: 76000000, monthlyContribution: 3000000 },
      { id: 'g-3', name: 'Kebebasan Finansial 2031', category: 'Target 2031', targetYear: 2031, targetAmount: 1000000000, currentAmount: 200000000, monthlyContribution: 8000000 }
    ]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    return { ...createDefaultState(), ...parsed };
  } catch {
    return createDefaultState();
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatIDR(val, hidden = false) {
  if (hidden) return 'Rp •••••••';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(val || 0));
}

function computeMetrics(state) {
  const txIncome = state.transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
  const txExpense = state.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
  const cashBalance = Number(state.balances.openingCash || 0) + txIncome - txExpense;

  const stockCost = state.investments.stocks.reduce((s, x) => s + Number(x.lots || 0) * 100 * Number(x.buyPrice || 0), 0);
  const stockValue = state.investments.stocks.reduce((s, x) => s + Number(x.lots || 0) * 100 * Number(x.currentPrice || 0), 0);

  const mutualCost = state.investments.mutuals.reduce((s, x) => s + Number(x.units || 0) * Number(x.buyNav || 0), 0);
  const mutualValue = state.investments.mutuals.reduce((s, x) => s + Number(x.units || 0) * Number(x.currentNav || 0), 0);

  const totalInvestmentCost = stockCost + mutualCost;
  const totalInvestmentValue = stockValue + mutualValue;
  const emergencyFund = Number(state.balances.emergencyFund || 0);
  const savingsFund = Number(state.balances.savingsFund || 0);
  const totalAssets = cashBalance + emergencyFund + savingsFund + totalInvestmentValue;

  return {
    txIncome, txExpense, cashBalance,
    stockCost, stockValue, stockPnL: stockValue - stockCost,
    mutualCost, mutualValue, mutualPnL: mutualValue - mutualCost,
    totalInvestmentCost, totalInvestmentValue,
    totalInvestmentPnL: totalInvestmentValue - totalInvestmentCost,
    emergencyFund, savingsFund, totalAssets
  };
}
