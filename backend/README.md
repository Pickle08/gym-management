# Gym Management System: Backend API

REST API untuk manajemen gym: member, membership, pembayaran, check-in, laporan, serta modul personal training (coaching, progres, jadwal sesi).
Dibangun dengan Laravel 13, MySQL, dan Laravel Sanctum (token auth).

## Fitur

- Auth token (Sanctum) dengan role `admin`, `staff`, `trainer`
- Member dengan kode otomatis (`GYM-00001`) dan QR token acak
- Membership plan, membership, pembayaran manual (cash / transfer / QRIS)
- Check-in manual atau via QR, anti double check-in (unique constraint DB)
- Dashboard dan laporan revenue/kehadiran
- Manajemen user (nonaktifkan akun, revoke token otomatis)
- Coaching: pengajuan, program, rencana nutrisi + estimasi TDEE
- Progres member (berat, lemak tubuh) dengan ringkasan menuju target
- Jadwal sesi PT: deteksi bentrok, jadwal berulang, kehadiran sesi
- Feature test otomatis untuk alur kritis

## Stack

PHP 8.2+ / Laravel 13 / MySQL 8 / Sanctum. Dev environment: Laragon.

## Instalasi

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Buat database `gym_db`, lalu atur `.env`:

```env
APP_TIMEZONE=Asia/Jakarta
FRONTEND_URL=http://localhost:5173
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=gym_db
DB_USERNAME=root
DB_PASSWORD=
```

Migrate dan seed (data demo hanya dibuat saat `APP_ENV=local`):

```bash
php artisan migrate:fresh --seed
php artisan serve
```

API ada di `http://127.0.0.1:8000/api`.

## Akun demo

| Role    | Email             | Password |
| ------- | ----------------- | -------- |
| Admin   | admin@gym.test    | password |
| Staff   | staff@gym.test    | password |
| Trainer | trainer@gym.test  | password |
| Trainer | trainer2@gym.test | password |

Hanya untuk development. Ganti sebelum deploy.

## Testing

Test berjalan di SQLite in-memory, tidak menyentuh database MySQL.

```bash
php artisan test
```

## Format response

Sukses:

```json
{ "success": true, "message": "OK", "data": {} }
```

Error (validasi 422, auth 401, forbidden 403, not found 404, aturan bisnis 422):

```json
{
    "success": false,
    "message": "Pesan error",
    "errors": { "field": ["detail"] }
}
```

List mengembalikan `data.items` dan `data.meta` (`current_page`, `last_page`, `per_page`, `total`).
Header wajib: `Authorization: Bearer <token>` dan `Accept: application/json`.

## Endpoint

Prefix `/api`. Role: A = admin, S = staff, T = trainer.

### Auth

| Method | Path           | Role   | Keterangan                                |
| ------ | -------------- | ------ | ----------------------------------------- |
| POST   | /auth/login    | publik | Login, dapat token (throttle 5/menit)     |
| POST   | /auth/logout   | semua  | Cabut token saat ini                      |
| GET    | /auth/me       | semua  | Profil user                               |
| PUT    | /auth/password | semua  | Ganti password, token device lain dicabut |

### Member

| Method | Path             | Role  | Keterangan                                                                            |
| ------ | ---------------- | ----- | ------------------------------------------------------------------------------------- |
| GET    | /members         | A S T | Query: `q`, `membership=active\|inactive`, `per_page`. Trainer hanya melihat kliennya |
| GET    | /members/{id}    | A S T | Detail + membership aktif                                                             |
| POST   | /members         | A S   | Buat member                                                                           |
| PUT    | /members/{id}    | A S   | Update member                                                                         |
| GET    | /members/{id}/qr | A S   | Payload QR                                                                            |
| DELETE | /members/{id}    | A     | Soft delete (ditolak jika masih punya membership aktif)                               |

### Plan, membership, payment

| Method            | Path                       | Role | Keterangan                                 |
| ----------------- | -------------------------- | ---- | ------------------------------------------ |
| GET               | /plans                     | A S  | Query: `active_only`                       |
| POST, PUT, DELETE | /plans, /plans/{id}        | A    | Hapus ditolak jika plan sudah dipakai      |
| GET               | /members/{id}/memberships  | A S  | Riwayat membership                         |
| POST              | /members/{id}/memberships  | A S  | Buat membership (`pending_payment`)        |
| GET               | /memberships/{id}          | A S  | Detail + payment                           |
| POST              | /memberships/{id}/cancel   | A S  | Batalkan (hanya yang belum dibayar)        |
| POST              | /memberships/{id}/payments | A S  | Catat pembayaran, membership jadi `active` |

### Attendance, dashboard, laporan

| Method | Path                  | Role  | Keterangan                                                             |
| ------ | --------------------- | ----- | ---------------------------------------------------------------------- |
| POST   | /attendances/check-in | A S   | Body: `member_id` ATAU `qr_token`                                      |
| GET    | /attendances          | A S T | Query: `date`, `from`, `to`, `member_id`. Trainer hanya klien miliknya |
| GET    | /dashboard/summary    | A S   | `revenue_this_month` null untuk staff                                  |
| GET    | /dashboard/expiring   | A S   | Query: `days` (default 7)                                              |
| GET    | /reports/attendance   | A S   | Query: `from`, `to`                                                    |
| GET    | /reports/revenue      | A     | Query: `from`, `to`, `group=day\|month`                                |

### User

| Method    | Path        | Role | Keterangan                          |
| --------- | ----------- | ---- | ----------------------------------- |
| GET, POST | /users      | A    | Query: `q`, `role`, `per_page`      |
| GET, PUT  | /users/{id} | A    | Ubah role, aktif/nonaktif, password |

### Coaching, progres, jadwal PT

Trainer hanya melihat data miliknya (di luar scope = 404, bukan 403).

| Method      | Path                            | Role  | Keterangan                                                                 |
| ----------- | ------------------------------- | ----- | -------------------------------------------------------------------------- |
| GET         | /trainers                       | A S   | Trainer aktif (untuk dropdown)                                             |
| GET         | /coaching-requests              | A S T | Query: `status`, `member_id`, `per_page`                                   |
| GET         | /coaching-requests/{id}         | A S T | Detail + estimasi BMR/TDEE                                                 |
| POST        | /coaching-requests              | A S   | Ajukan coaching atas nama member                                           |
| POST        | /coaching-requests/{id}/cancel  | A S   | Batalkan pengajuan pending                                                 |
| PATCH       | /coaching-requests/{id}/respond | A T   | `accept` (`duration_weeks`, `start_date`) atau `reject` (`reject_reason`)  |
| GET         | /programs                       | A S T | Query: `current`, `member_id`                                              |
| GET         | /programs/{id}                  | A S T | Detail program + assessment                                                |
| PUT         | /programs/{id}/nutrition        | A T   | Kalori dan makro                                                           |
| PATCH       | /programs/{id}/status           | A T   | `completed` atau `cancelled`                                               |
| GET, POST   | /programs/{id}/logs             | A T   | Riwayat progres + ringkasan; catat progres                                 |
| PUT, DELETE | /progress-logs/{id}             | A T   | Edit/hapus selama program aktif                                            |
| GET         | /pt-sessions                    | A S T | Query: `from`, `to` (default 7 hari), `program_id`, `trainer_id`, `status` |
| POST        | /programs/{id}/sessions         | A T   | `date`, `start_time`, `end_time`, `repeat_weeks` (1-12)                    |
| PUT         | /pt-sessions/{id}               | A T   | Ubah sesi terjadwal                                                        |
| PATCH       | /pt-sessions/{id}/attendance    | A T   | `attended` atau `no_show`                                                  |
| POST        | /pt-sessions/{id}/cancel        | A T   | Batalkan sesi terjadwal                                                    |

## Aturan bisnis

**Membership dan pembayaran**

- Membership dibuat `pending_payment`; menjadi `active` hanya lewat pembayaran, dengan nominal pas (tanpa cicilan).
- Harga di-snapshot ke membership. `end_date` inklusif (30 hari mulai 24 Nov berakhir 23 Des).
- Perpanjangan menyambung dari `end_date` terakhir + 1 hari. Status expired dihitung dari tanggal, tidak disimpan.
- Payment append-only; koreksi butuh fitur void/refund terpisah.
- Satu check-in per member per hari (Asia/Jakarta), dijaga unique constraint `(member_id, attendance_date)`.
- Admin tidak bisa menonaktifkan atau mengubah role dirinya sendiri. Perubahan role/password/status mencabut semua token user.

**Coaching**

- Pengajuan butuh membership aktif; satu member maksimal 1 pengajuan pending dan 1 program berjalan.
- Accept = ubah status pengajuan + buat program dalam satu transaction. Status program `active/completed/cancelled`; "expired" dihitung dari `end_date`.
- Kalori harian harus sesuai makro (protein×4 + karbo×4 + lemak×9) dengan toleransi 10%. Estimasi TDEE (Mifflin-St Jeor) hanya referensi dan butuh gender serta tanggal lahir member.
- Trainer hanya melihat member yang sedang dia tangani plus pengajuan, program, progres, dan sesi miliknya. Staff tidak punya akses ke data progres badan.
- Progres: satu pencatatan per tanggal per program (unique constraint), tanggal dalam periode program dan tidak di masa depan, riwayat dibekukan saat program ditutup.
- Jadwal PT: bentrok dicek ketat per trainer (sesi beruntun boleh), penulisan jadwal diserialisasi per trainer dengan lock, jadwal berulang all-or-nothing. Menutup program otomatis membatalkan sesi mendatang.

## Keputusan desain

- **Token Bearer, bukan cookie SPA:** frontend dan backend bisa beda domain tanpa urusan CORS cookie.
- **Role di `users.role`:** tiga role statis, library permission dianggap berlebihan.
- **Race condition:** operasi uang dan jadwal memakai DB transaction + `lockForUpdate`; check-in dan progres dijaga unique constraint.
- **Soft delete member:** riwayat pembayaran dan kehadiran tidak boleh hilang.
- **Akses berbasis kepemilikan:** scope query (`visibleTo`) dipakai di semua endpoint trainer, hasil di luar scope dibalas 404.

## Belum dikerjakan

Kelas dan booking, equipment, invoice PDF, reminder expiry, forgot password, void/refund payment, portal member (saat ini staff dan trainer yang input), foto progres, workout builder (`exercises_json`), cek bentrok sesi PT dengan jadwal kelas.
