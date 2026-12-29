const STORAGE_KEY = "faifin_v2_1_data";

const DEFAULT_DATA = {
  profile: {
    brand: "FAIFIN",
    tagline: "Kelola Uang Pribadi 2031",
    greeting: "Halo, Faisal",
    quote: "“Disiplin kecil tiap bulan, hasil besar di 2031.”",
    tips: "Kelola uang dengan disiplin, cek lot & harga beli sebelum simpan."
  },
  buckets: { pribadi: 1000000, cadangan: 150000 },
  target: { total2031: 51000000, yearly: 10200000 },
  stocks: [
    { id: "s1", ticker: "SIDO", lot: 3, price: 416, feePct: 0.15 },
    { id: "s2", ticker: "MPMX", lot: 1, price: 1250, feePct: 0.15 },
    { id: "s3", ticker: "TAPG", lot: 1, price: 1250, feePct: 0.15 },
    { id: "s4", ticker: "SMSM", lot: 1, price: 1250, feePct: 0.15 }
  ],
  reksadana: [
    { id: "r1", name: "Pasar Uang", amount: 200000 },
    { id: "r2", name: "Indeks/Saham", amount: 150000 }
  ],
  transactions: [
    { id: "t1", date: "2026-12-01", type: "income", bucket: "pribadi", note: "Dana awal", amount: 2000000 }
  ],
  history6M: [1000000, 1250000, 1400000, 1750000, 1880000, 2000000]
};

let state = loadState();
let editingStockId = null;
let editingRdId = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    return { ...structuredClone(DEFAULT_DATA), ...JSON.parse(raw) };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function fmtRp(num) {
  return "Rp" + Math.round(Number(num || 0)).toLocaleString("id-ID");
}

function stockTotal(s) {
  const base = Number(s.lot || 0) * 100 * Number(s.price || 0);
  const fee = Math.round(base * (Number(s.feePct || 0) / 100));
  return { base, fee, total: base + fee };
}

function renderAll() {
  const sumStocks = state.stocks.reduce((acc, s) => acc + stockTotal(s).total, 0);
  const sumRd = state.reksadana.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const sumPribadi = Number(state.buckets.pribadi || 0);
  const sumCadangan = Number(state.buckets.cadangan || 0);
  const netWorth = sumStocks + sumRd + sumPribadi + sumCadangan;

  const income = state.transactions.filter(t => t.type === "income").reduce((a, b) => a + Number(b.amount || 0), 0);
  const expense = state.transactions.filter(t => t.type === "expense").reduce((a, b) => a + Number(b.amount || 0), 0);

  // Profile
  document.getElementById("brandTitle").textContent = state.profile.brand;
  document.getElementById("brandTitleFooter").textContent = state.profile.brand;
  document.getElementById("brandTagline").textContent = state.profile.tagline;
  document.getElementById("greetingText").textContent = state.profile.greeting;
  document.getElementById("sidebarQuote").textContent = state.profile.quote;
  document.getElementById("tipsText").textContent = state.profile.tips;

  // KPIs
  document.getElementById("kpiNetWorth").textContent = fmtRp(netWorth);
  document.getElementById("kpiIncome").textContent = fmtRp(income);
  document.getElementById("kpiExpense").textContent = fmtRp(expense);
  document.getElementById("latestChartBadge").textContent = fmtRp(netWorth);

  // Portfolio summary
  document.getElementById("sumSaham").textContent = fmtRp(sumStocks);
  document.getElementById("countSaham").textContent = `${state.stocks.length} Emiten`;
  document.getElementById("sumReksadana").textContent = fmtRp(sumRd);

  // Stock cards
  const sahamCards = document.getElementById("sahamCards");
  sahamCards.innerHTML = state.stocks.map(s => {
    const info = stockTotal(s);
    return `
      <div class="asset-item">
        <div class="sym">${s.ticker}</div>
        <div class="meta">${s.lot} lot @ ${fmtRp(s.price)}</div>
        <div class="val">${fmtRp(info.total)}</div>
        <div class="asset-actions">
          <button class="btn secondary" onclick="editStock('${s.id}')">Edit</button>
          <button class="btn danger" onclick="deleteStock('${s.id}')">Hapus</button>
        </div>
      </div>
    `;
  }).join("");

  // Reksadana cards
  const rdCards = document.getElementById("reksadanaCards");
  rdCards.innerHTML = state.reksadana.map(r => `
    <div class="asset-item">
      <div class="sym">${r.name}</div>
      <div class="meta">Reksadana</div>
      <div class="val">${fmtRp(r.amount)}</div>
      <div class="asset-actions">
        <button class="btn secondary" onclick="editRd('${r.id}')">Edit</button>
        <button class="btn danger" onclick="deleteRd('${r.id}')">Hapus</button>
      </div>
    </div>
  `).join("");

  // Allocations
  const allocs = [
    { label: "Pribadi", val: sumPribadi, color: "#22c55e" },
    { label: "Saham", val: sumStocks, color: "#3b82f6" },
    { label: "Reksadana", val: sumRd, color: "#f59e0b" },
    { label: "Cadangan", val: sumCadangan, color: "#a855f7" }
  ];
  document.getElementById("allocationList").innerHTML = allocs.map(a => {
    const pct = netWorth > 0 ? ((a.val / netWorth) * 100).toFixed(1) : "0.0";
    return `<div class="alloc-row"><span><strong style="color:${a.color}">●</strong> ${a.label}</span><span>${fmtRp(a.val)} (${pct}%)</span></div>`;
  }).join("");

  // Target 2031
  const targetTotal = Number(state.target.total2031 || 51000000);
  const targetYearly = Number(state.target.yearly || 10200000);
  const pct = Math.min(100, (netWorth / targetTotal) * 100);
  document.getElementById("target2031Text").textContent = fmtRp(targetTotal);
  document.getElementById("targetYearlyText").textContent = fmtRp(targetYearly);
  document.getElementById("targetPctText").textContent = pct.toFixed(1) + "%";
  document.getElementById("targetRemainText").textContent = fmtRp(Math.max(0, targetTotal - netWorth));
  document.getElementById("targetBar").style.width = pct + "%";

  // Tables
  document.getElementById("txTableBody").innerHTML = state.transactions.map(t => `
    <tr>
      <td>${t.date}</td>
      <td>${t.type === "income" ? "Pemasukan" : "Pengeluaran"}</td>
      <td>${t.bucket}</td>
      <td>${t.note || "-"}</td>
      <td>${fmtRp(t.amount)}</td>
      <td><button class="btn danger" onclick="deleteTx('${t.id}')">Hapus</button></td>
    </tr>
  `).join("");

  const portoRows = [
    ...state.stocks.map(s => {
      const info = stockTotal(s);
      return `<tr><td>Saham</td><td>${s.ticker}</td><td>${s.lot}</td><td>${fmtRp(s.price)}</td><td>${s.feePct}%</td><td>${fmtRp(info.total)}</td><td><button class="btn danger" onclick="deleteStock('${s.id}')">Hapus</button></td></tr>`;
    }),
    ...state.reksadana.map(r => `<tr><td>Reksadana</td><td>${r.name}</td><td>-</td><td>-</td><td>-</td><td>${fmtRp(r.amount)}</td><td><button class="btn danger" onclick="deleteRd('${r.id}')">Hapus</button></td></tr>`)
  ];
  document.getElementById("portoTableBody").innerHTML = portoRows.join("");

  // Settings inputs
  document.getElementById("inpBrand").value = state.profile.brand;
  document.getElementById("inpTagline").value = state.profile.tagline;
  document.getElementById("inpGreeting").value = state.profile.greeting;
  document.getElementById("inpQuote").value = state.profile.quote;
  document.getElementById("inpTips").value = state.profile.tips;
  document.getElementById("inpTarget2031").value = targetTotal;
  document.getElementById("inpTargetYearly").value = targetYearly;

  drawLineChart([...state.history6M.slice(0, -1), netWorth]);
}

function drawLineChart(values) {
  const canvas = document.getElementById("lineChart");
  const ctx = canvas.getContext("2d");
  const w = canvas.width = canvas.clientWidth || 500;
  const h = canvas.height = 175;
  ctx.clearRect(0, 0, w, h);

  const maxV = Math.max(...values, 1);
  const padX = 26, padY = 20;
  const stepX = (w - padX * 2) / Math.max(values.length - 1, 1);

  ctx.beginPath();
  values.forEach((v, i) => {
    const x = padX + i * stepX;
    const y = h - padY - ((v / maxV) * (h - padY * 2));
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 3;
  ctx.stroke();

  values.forEach((v, i) => {
    const x = padX + i * stepX;
    const y = h - padY - ((v / maxV) * (h - padY * 2));
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#6ee7b7";
    ctx.fill();
  });
}

function hitungModalSaham() {
  const lot = Math.max(0, Number(document.getElementById("sahamLot").value || 0));
  const price = Math.max(0, Number(document.getElementById("sahamHarga").value || 0));
  const feePct = Math.max(0, Number(document.getElementById("sahamFeePct").value || 0));
  const lembar = lot * 100;
  const base = lembar * price;
  const fee = Math.round(base * (feePct / 100));
  document.getElementById("calcLembar").textContent = lembar.toLocaleString("id-ID");
  document.getElementById("calcFee").textContent = fmtRp(fee);
  document.getElementById("calcTotal").textContent = fmtRp(base + fee);
}

function openModal(id) { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }

window.editStock = (id) => {
  const s = state.stocks.find(x => x.id === id);
  if (!s) return;
  editingStockId = id;
  document.getElementById("sahamTicker").value = s.ticker;
  document.getElementById("sahamLot").value = s.lot;
  document.getElementById("sahamHarga").value = s.price;
  document.getElementById("sahamFeePct").value = s.feePct;
  hitungModalSaham();
  openModal("modalSaham");
};

window.deleteStock = (id) => {
  state.stocks = state.stocks.filter(s => s.id !== id);
  saveState(); renderAll();
};

window.editRd = (id) => {
  const r = state.reksadana.find(x => x.id === id);
  if (!r) return;
  editingRdId = id;
  document.getElementById("rdName").value = r.name;
  document.getElementById("rdAmount").value = r.amount;
  openModal("modalReksadana");
};

window.deleteRd = (id) => {
  state.reksadana = state.reksadana.filter(r => r.id !== id);
  saveState(); renderAll();
};

window.deleteTx = (id) => {
  state.transactions = state.transactions.filter(t => t.id !== id);
  saveState(); renderAll();
};

// Navigation
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const page = btn.dataset.page;
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.getElementById("page-" + page).classList.add("active");
  });
});

// Modal triggers
["btnOpenModalSaham", "btnOpenModalSaham2"].forEach(id => {
  document.getElementById(id)?.addEventListener("click", () => {
    editingStockId = null;
    document.getElementById("sahamTicker").value = "";
    document.getElementById("sahamLot").value = 1;
    document.getElementById("sahamHarga").value = 340;
    document.getElementById("sahamFeePct").value = 0.15;
    hitungModalSaham();
    openModal("modalSaham");
  });
});

["btnOpenModalReksadana", "btnOpenModalReksadana2"].forEach(id => {
  document.getElementById(id)?.addEventListener("click", () => {
    editingRdId = null;
    document.getElementById("rdName").value = "";
    document.getElementById("rdAmount").value = 200000;
    openModal("modalReksadana");
  });
});

document.querySelectorAll("[data-close]").forEach(btn => {
  btn.addEventListener("click", () => closeModal(btn.dataset.close));
});

["sahamLot", "sahamHarga", "sahamFeePct"].forEach(id => {
  document.getElementById(id)?.addEventListener("input", hitungModalSaham);
});

document.getElementById("btnSimpanSaham").addEventListener("click", () => {
  const ticker = (document.getElementById("sahamTicker").value || "").trim().toUpperCase();
  const lot = Math.max(1, Number(document.getElementById("sahamLot").value || 1));
  const price = Math.max(1, Number(document.getElementById("sahamHarga").value || 1));
  const feePct = Math.max(0, Number(document.getElementById("sahamFeePct").value || 0));
  if (!ticker) return alert("Isi kode emiten dulu.");

  if (editingStockId) {
    state.stocks = state.stocks.map(s => s.id === editingStockId ? { ...s, ticker, lot, price, feePct } : s);
  } else {
    state.stocks.push({ id: "s_" + Date.now(), ticker, lot, price, feePct });
  }
  saveState(); renderAll(); closeModal("modalSaham");
});

document.getElementById("btnSimpanReksadana").addEventListener("click", () => {
  const name = (document.getElementById("rdName").value || "").trim();
  const amount = Math.max(0, Number(document.getElementById("rdAmount").value || 0));
  if (!name) return alert("Isi nama reksadana.");

  if (editingRdId) {
    state.reksadana = state.reksadana.map(r => r.id === editingRdId ? { ...r, name, amount } : r);
  } else {
    state.reksadana.push({ id: "r_" + Date.now(), name, amount });
  }
  saveState(); renderAll(); closeModal("modalReksadana");
});

document.getElementById("btnAddTx").addEventListener("click", () => {
  const date = document.getElementById("txDate").value || "2026-12-30";
  const type = document.getElementById("txType").value;
  const bucket = document.getElementById("txBucket").value;
  const amount = Math.max(0, Number(document.getElementById("txAmount").value || 0));
  const note = document.getElementById("txNote").value.trim();

  state.transactions.unshift({ id: "t_" + Date.now(), date, type, bucket, note, amount });
  const delta = type === "income" ? amount : -amount;
  state.buckets[bucket] = Math.max(0, Number(state.buckets[bucket] || 0) + delta);
  saveState(); renderAll();
});

document.getElementById("btnSaveTarget").addEventListener("click", () => {
  state.target.total2031 = Math.max(1, Number(document.getElementById("inpTarget2031").value || 51000000));
  state.target.yearly = Math.max(1, Number(document.getElementById("inpTargetYearly").value || 10200000));
  saveState(); renderAll();
});

document.getElementById("btnSaveProfile").addEventListener("click", () => {
  state.profile.brand = document.getElementById("inpBrand").value.trim() || "FAIFIN";
  state.profile.tagline = document.getElementById("inpTagline").value.trim() || "Kelola Uang Pribadi 2031";
  state.profile.greeting = document.getElementById("inpGreeting").value.trim() || "Halo, Faisal";
  state.profile.quote = document.getElementById("inpQuote").value.trim() || "“Disiplin kecil tiap bulan, hasil besar di 2031.”";
  state.profile.tips = document.getElementById("inpTips").value.trim() || "Kelola uang dengan disiplin.";
  saveState(); renderAll();
});

document.getElementById("btnExportJson").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "faifin-backup-2031.json";
  a.click();
});

document.getElementById("inpImportJson").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    state = { ...structuredClone(DEFAULT_DATA), ...parsed };
    saveState(); renderAll();
  } catch {
    alert("File JSON tidak valid.");
  }
});

document.getElementById("btnResetData").addEventListener("click", () => {
  if (!confirm("Reset semua data ke default FaiFin?")) return;
  state = structuredClone(DEFAULT_DATA);
  saveState(); renderAll();
});

document.getElementById("ocrImageInput")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  const statusEl = document.getElementById("ocrStatus");
  if (!file) return;
  if (!window.Tesseract) {
    statusEl.textContent = "OCR offline/belum termuat; isi kode emiten, lot, dan harga manual.";
    return;
  }
  statusEl.textContent = "Membaca gambar...";
  try {
    const { data } = await window.Tesseract.recognize(file, "eng");
    const text = (data.text || "").toUpperCase();
    const tickerMatch = text.match(/[A-Z]{4}/);
    if (tickerMatch) document.getElementById("sahamTicker").value = tickerMatch[0];
    statusEl.textContent = "Selesai dibaca. Cek lot & harga beli sebelum simpan.";
  } catch {
    statusEl.textContent = "Gagal baca gambar; isi manual saja.";
  }
});

document.getElementById("txDate").value = "2026-12-30";
hitungModalSaham();
renderAll();
