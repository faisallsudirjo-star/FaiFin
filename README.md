# FAIFAN — Personal Finance Management Dashboard

Aplikasi web manajemen keuangan pribadi, tabungan, dana darurat, saham (IDX), reksa dana syariah, OCR screenshot portofolio (Tesseract.js), anggaran bulanan, target jangka panjang hingga 2031, serta laporan CSV & backup/restore JSON.

## Struktur Folder
```text
FAIFAN/
├── index.html
├── README.md
├── css/
│   └── styles.css
└── js/
    ├── state.js
    ├── charts.js
    └── app.js
```

## Cara Menjalankan
1. Ekstrak file `FAIFAN.zip`.
2. Jalankan server lokal sederhana agar fitur browser & OCR berjalan optimal:
   - **Python**: `python -m http.server 8080` lalu buka `http://localhost:8080`
   - **VS Code**: gunakan ekstensi *Live Server*.
3. Semua data disimpan otomatis di `localStorage` browser. Gunakan menu **Pengaturan → Unduh Backup JSON** untuk memindahkan data antar perangkat.
