# Gym Management System: Frontend

Dashboard untuk Gym Management System, terhubung ke [REST API Laravel](../backend/README.md). Dipakai oleh admin, staff, dan trainer.

## Fitur

**Operasional gym**

- Login token-based dengan guard route per role
- Dashboard ringkasan (check-in hari ini, member aktif, membership hampir expired, revenue)
- Member: daftar dengan pencarian, filter, dan pagination; tambah/edit; QR; hapus
- Detail member: riwayat membership, beli/perpanjang, catat pembayaran, batalkan, riwayat coaching
- Check-in: input scanner USB, cari member, atau scan QR lewat kamera
- Riwayat kehadiran dengan filter tanggal dan member
- Laporan revenue dan kehadiran (grafik)
- Manajemen plan dan user (admin), ganti password

**Personal training (coaching)**

- Pengajuan coaching oleh staff atas nama member; inbox trainer untuk terima atau tolak
- Detail program: assessment awal, rencana nutrisi (kalori dan makro) dengan estimasi BMR/TDEE
- Progres member: ringkasan menuju target, grafik tren berat dan lemak tubuh, riwayat pencatatan
- Jadwal sesi PT mingguan: jadwal berulang, deteksi bentrok, pencatatan kehadiran sesi

## Stack

React (Vite), Tailwind CSS v3, React Router, Axios, Recharts, html5-qrcode, qrcode.react.

## Menjalankan

Prasyarat: Node 20.19+ atau 22.12+, dan backend sudah berjalan (lihat README backend).

```bash
cd frontend
npm install
cp .env.example .env     # sesuaikan VITE_API_URL
npm run dev
```

Buka `http://localhost:5173`. `FRONTEND_URL` di `.env` backend harus sama persis dengan origin ini (CORS).

| Script            | Fungsi                               |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Dev server                           |
| `npm run build`   | Build produksi ke `dist/`            |
| `npm run preview` | Menjalankan hasil build secara lokal |
| `npm run lint`    | ESLint                               |

Variabel environment:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

Mengubah `.env` memerlukan restart `npm run dev`.

## Akun demo

| Role    | Email             | Password |
| ------- | ----------------- | -------- |
| Admin   | admin@gym.test    | password |
| Staff   | staff@gym.test    | password |
| Trainer | trainer@gym.test  | password |
| Trainer | trainer2@gym.test | password |

Hanya untuk development. Data demo berasal dari `php artisan migrate:fresh --seed` di backend.

## Akses per role

| Halaman                                         | Admin | Staff |             Trainer             |
| ----------------------------------------------- | :---: | :---: | :-----------------------------: |
| Dashboard                                       |   ✓   |   ✓   |      diarahkan ke Coaching      |
| Members (lihat)                                 |   ✓   |   ✓   | ✓ (klien yang sedang ditangani) |
| Tambah/edit member, QR, membership, pembayaran  |   ✓   |   ✓   |                                 |
| Hapus member                                    |   ✓   |       |                                 |
| Check-in                                        |   ✓   |   ✓   |                                 |
| Riwayat kehadiran                               |   ✓   |   ✓   |          ✓ (kliennya)           |
| Laporan kehadiran                               |   ✓   |   ✓   |                                 |
| Laporan revenue                                 |   ✓   |       |                                 |
| Plans, Users                                    |   ✓   |       |                                 |
| Coaching: pengajuan dan program (lihat)         |   ✓   |   ✓   |          ✓ (miliknya)           |
| Buat pengajuan coaching                         |   ✓   |   ✓   |                                 |
| Terima/tolak pengajuan, nutrisi, status program |   ✓   |       |          ✓ (miliknya)           |
| Progres badan (lihat dan catat)                 |   ✓   |       |          ✓ (miliknya)           |
| Jadwal sesi PT (lihat)                          |   ✓   |   ✓   |          ✓ (miliknya)           |
| Jadwal sesi PT (buat, edit, kehadiran, batal)   |   ✓   |       |          ✓ (miliknya)           |

Guard di frontend hanya untuk UX. Pembatasan sebenarnya dijaga middleware role dan scope kepemilikan di backend; data trainer lain dibalas 404.

## Struktur

```
src/
  lib/          api (Axios + interceptor), format (tanggal, rupiah), date, coaching (konstanta)
  context/      AuthContext (sesi, login, logout)
  hooks/        useDebounce, useApiData (fetch generik dengan reload dan abort)
  components/   Modal, Pagination, FormField, StatusBadge, layout, modal form per fitur
  pages/        Login, Dashboard, Members, MemberDetail, CheckIn, Attendance,
                Reports, Plans, Users, Coaching, ProgramDetail, Schedule, NotFound
```

## Catatan teknis

- **Token di `localStorage`.** Praktis untuk SPA yang dipisah domain dari API, tapi rentan jika ada celah XSS. Karena itu tidak ada HTML mentah dari data user yang dirender. Alternatif yang lebih ketat: cookie httpOnly (Sanctum SPA), dengan konsekuensi urusan CORS dan SameSite.
- **Response 401 di mana pun** otomatis mengeluarkan user dan membersihkan token.
- **Request pencarian dibatalkan** (`AbortController`) kalau kalah cepat dari yang baru, supaya hasil lama tidak menimpa hasil baru.
- **Validasi ganda.** Form menampilkan error per field dari backend (422). Beberapa pratinjau (misalnya kalori dari makro) dihitung di client hanya untuk bantuan UX; aturan yang berlaku tetap di backend.
- **Tanggal di-parse manual** (bukan `new Date('YYYY-MM-DD')`) supaya tidak bergeser sehari karena timezone. "Hari ini" mengikuti timezone browser, sama dengan backend (Asia/Jakarta) untuk pengguna di Indonesia.
- **Scan QR lewat kamera butuh HTTPS** (atau `localhost`). Scanner USB bekerja seperti keyboard lewat input kode.
- **Data di luar scope** (misalnya program trainer lain) tampil sebagai "Data tidak ditemukan", sama dengan data yang memang tidak ada.

## Batasan

- Dioptimalkan untuk desktop dan tablet; di layar HP tabel perlu digeser horizontal.
- Belum ada test otomatis di frontend (backend sudah punya feature test).
- Tampilan masih fungsional dan belum melalui polish visual.
- Belum ada: portal member (staff dan trainer yang input atas nama member), foto progres, workout builder, kelas dan booking, invoice PDF, forgot password.
