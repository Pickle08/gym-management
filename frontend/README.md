# Gym Management System: Frontend

Dashboard admin untuk Gym Management System. Terhubung ke [REST API Laravel](../backend/README.md).

## Fitur

- Login token-based dengan guard route per role (admin, staff, trainer)
- Dashboard ringkasan (check-in hari ini, member aktif, revenue)
- Member: list dengan search, filter, pagination; form tambah/edit; QR; hapus
- Detail member: riwayat membership, beli/perpanjang, catat pembayaran, batalkan
- Check-in: input scanner USB, cari member, scan QR lewat kamera
- Riwayat kehadiran dengan filter tanggal dan member
- Laporan revenue dan kehadiran (grafik)
- Manajemen plan dan user (admin), ganti password

## Stack

React (Vite), Tailwind CSS v3, React Router, Axios, Recharts, html5-qrcode, qrcode.react.

## Menjalankan

Prasyarat: Node 20.19+ atau 22.12+, dan backend sudah jalan (lihat README backend).

```bash
cd frontend
npm install
cp .env.example .env     # sesuaikan VITE_API_URL
npm run dev
```

Buka `http://localhost:5173`. Pastikan `FRONTEND_URL` di `.env` backend sama persis dengan origin ini (CORS).

Build produksi:

```bash
npm run build
```

## Akun demo

| Role    | Email            | Password |
| ------- | ---------------- | -------- |
| Admin   | admin@gym.test   | password |
| Staff   | staff@gym.test   | password |
| Trainer | trainer@gym.test | password |

## Akses per role

| Halaman                                                  | Admin | Staff |        Trainer         |
| -------------------------------------------------------- | :---: | :---: | :--------------------: |
| Dashboard                                                |   ✓   |   ✓   | (diarahkan ke Members) |
| Members (lihat)                                          |   ✓   |   ✓   |           ✓            |
| Members (tambah/edit/QR), detail membership & pembayaran |   ✓   |   ✓   |                        |
| Hapus member                                             |   ✓   |       |                        |
| Check-in, Laporan kehadiran                              |   ✓   |   ✓   |                        |
| Laporan revenue                                          |   ✓   |       |                        |
| Riwayat kehadiran                                        |   ✓   |   ✓   |           ✓            |
| Plans, Users                                             |   ✓   |       |                        |

Guard di frontend hanya untuk UX. Pembatasan sebenarnya dijaga middleware role di backend.

## Struktur

```
src/
  lib/          api client (Axios), format tanggal/rupiah
  context/      AuthContext (sesi, login, logout)
  hooks/        useDebounce, useApiData
  components/   Modal, Pagination, FormField, layout, modal form
  pages/        satu file per halaman
```

## Catatan teknis

- Token disimpan di `localStorage`. Praktis untuk SPA yang dipisah domain dari API, tapi rentan jika ada celah XSS. Karena itu tidak ada HTML mentah dari data user yang dirender. Alternatif yang lebih ketat: cookie httpOnly (Sanctum SPA).
- Response 401 di mana pun otomatis mengeluarkan user dan membersihkan token.
- Scan QR lewat kamera butuh HTTPS (atau `localhost`).
- Request pencarian dibatalkan (`AbortController`) jika kalah cepat dari yang baru, supaya hasil lama tidak menimpa hasil baru.

## Batasan

- Dioptimalkan untuk desktop dan tablet. Di layar HP tabel perlu digeser horizontal.
- Belum ada: halaman profil trainer, kelas dan booking, equipment, invoice PDF, reminder expiry, forgot password.
