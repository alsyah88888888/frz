# Panduan Penggunaan GA4 Export Growth Agent — PT Fortune Reef Zona

Folder ini adalah ruang kerja untuk **AI Export Growth Agent** Anda.

## Cara Pakai Setiap Minggu (Cukup 3 Menit)

### 1. Ekspor Data dari Google Analytics 4 (`G-6J5J18BJ95`) — Cukup 1 File Saja!
Buka [analytics.google.com](https://analytics.google.com) → klik menu kiri **Laporan (Reports)** → di halaman **Ringkasan laporan** klik ikon **Bagikan laporan ↗** (kanan atas) → **Download file** → **Download CSV**.
Simpan file `.csv` tersebut ke folder `analytics-reports/inbox/`. *(Tidak perlu hapus file `sample-*.csv` — agent otomatis memprioritaskan file asli Anda!)*

### 2. Jalankan Analyzer (atau langsung minta ke AI di chat!)
Jalankan di Terminal:
```bash
node scripts/ga4-export-agent.js
```
Atau cukup ketik di chat Antigravity:
> **"Jalankan agent GA4 minggu ini dan siapkan aksi untuk dapat buyer luar negeri"**

### 3. Hasil yang Otomatis Dibuat
- `analytics-reports/output/latest-brief.json` — data bersih (sudah dipisahkan bot vs calon buyer asli).
- `analytics-reports/output/latest-action-plan.md` — laporan eksekutif, daftar aksi prioritas, dan paket link ber-UTM siap pakai.
- AI Agent akan langsung menyiapkan:
  1. Rekomendasi/eksekusi perbaikan SEO & CRO di website Anda.
  2. 2 Draft postingan **LinkedIn B2B** berbahasa Inggris + link ber-UTM.
  3. Template pesan outreach & follow-up buyer luar negeri (WhatsApp & Email).

---

## Upgrade ke Otomatis Penuh via GA4 Data API (Opsional Nanti)
Jika trafik sudah tinggi dan Anda ingin menarik data GA4 tanpa download CSV manual:
1. Buat *Service Account* di Google Cloud Console → aktifkan **Google Analytics Data API** → unduh file JSON kunci sebagai `ga4-key.json` *(sudah otomatis diabaikan oleh `.gitignore`, jangan pernah di-push ke GitHub)*.
2. Tambahkan email Service Account tersebut sebagai **Viewer** di GA4 → Admin → Pengelolaan akses properti.
3. Simpan Property ID (`402464134`) dan jalankan penjadwalan mingguan lewat `/automation` di Antigravity.
