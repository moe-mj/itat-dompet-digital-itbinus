# Dompet Digital Kampus - Kelompok 6 (Tema B)

Aplikasi dompet digital kampus untuk seleksi IT Architecture & Technology.
Kasus khusus: tombol **"Bayar" tertekan dua kali, tapi saldo hanya boleh terpotong sekali**,
dan saldo tidak boleh minus / uang tidak boleh hilang saat transfer gagal di tengah jalan.

| Bagian    | Teknologi                                              |
|-----------|--------------------------------------------------------|
| Frontend  | React 19 + TypeScript + Vite + Tailwind CSS v4         |
| Backend   | ASP.NET Core 8 Web API (C#), EF Core 8, JWT, BCrypt    |
| Database  | PostgreSQL (Supabase atau lokal)                       |
| Cache     | IMemoryCache                                           |
| Test      | xUnit + WebApplicationFactory (PostgreSQL asli)        |
| Dokumen API | Swagger (`/swagger`)                                 |

## Struktur folder

```
backend/              REST API (.NET 8)
  Controllers/        Endpoint
  Services/           Logika bisnis: TransferService, TopupService, IdempotencyService
  Data/               AppDbContext + DbSeeder (seed data)
  Migrations/         Migration EF Core
frontend/             Aplikasi React
tests/Backend.Tests/  Test otomatis kasus khusus
docs/
  TESTING.md          Checklist dan hasil tes manual
DompetDigital.sln     Solution (backend + test)
```

## Versi yang dibutuhkan

- .NET SDK 8.0
- Node.js 20.19+ atau 22.12+ dan npm
- PostgreSQL 14+ di laptop, **hanya untuk menjalankan test** (`dotnet test`).
  Aplikasi sendiri memakai database Supabase (lihat bagian 1).

## 1. Menjalankan backend

1. Siapkan file konfigurasi `backend/appsettings.Development.json`.
   File ini berisi password database dan kunci JWT, jadi **sengaja tidak ada di GitHub**.

   - **Dari ZIP pengumpulan:** file sudah tersedia dan terhubung ke database Supabase. Langsung ke langkah 2.
   - **Dari clone GitHub:** buat dari file contoh, lalu isi sendiri:

     ```bash
     cd backend
     cp appsettings.DevelopmentExample.json appsettings.Development.json
     ```

     ```json
     "ConnectionStrings": {
       "DefaultConnection": "Host=localhost;Port=5432;Database=dompet_dev;Username=postgres;Password=postgres"
     },
     "Jwt": {
       "Key": "isi-dengan-string-acak-minimal-32-karakter",
       "Issuer": "DompetDigitalKampus",
       "Audience": "DompetDigitalKampusClient"
     }
     ```

     Contoh di atas memakai PostgreSQL lokal. Untuk Supabase, ganti `DefaultConnection`
     dengan connection string dari *Supabase → Project Settings → Database*.

2. Jalankan:

   ```bash
   dotnet dev-certs https --trust   # sekali saja
   dotnet run --launch-profile https
   ```

   Saat environment `Development`, backend otomatis menjalankan **migration** dan **seed data**.
   Swagger: <https://localhost:7216/swagger>

## 2. Menjalankan frontend

```bash
cd frontend
npm install
cp .env.example .env.local     # Windows: Copy-Item .env.example .env.local
npm run dev
```

Buka <http://localhost:5173>. Pastikan `.env.local` berisi:

```env
VITE_API_BASE_URL=https://localhost:7216/api/v1
VITE_DEMO_MODE=false
```

> `VITE_DEMO_MODE=true` hanya untuk mencoba tampilan tanpa backend (data di localStorage).
> Untuk penilaian dan video demo, gunakan `false`.

## 3. Akun demo (seed data)

| Role  | Email                 | Password    | Saldo awal |
|-------|-----------------------|-------------|------------|
| Admin | admin@gmail.com       | `Admin123!` | 0          |
| User  | mahasiswa@gmail.com   | `User123!`  | Rp125.000  |
| User  | kantin@gmail.com      | `User123!`  | Rp45.000   |

Seed juga membuat contoh transaksi: 2 top up dari admin dan 2 pembayaran mahasiswa → kantin.

## 4. Menjalankan test

Test berjalan terhadap **PostgreSQL asli** (karena kasus khusus bergantung pada
`SELECT ... FOR UPDATE`, `INSERT ... ON CONFLICT`, dan transaksi database).
Test membuat ulang database setiap kali dijalankan, jadi gunakan database **khusus test**
(nama database wajib mengandung kata `test`, jika tidak test menolak berjalan).

```bash
# default: Host=localhost;Port=5432;Database=dompet_test;Username=postgres;Password=postgres
dotnet test

# atau tentukan sendiri
TEST_DB_CONNECTION="Host=localhost;Database=dompet_test;Username=postgres;Password=xxx" dotnet test
# PowerShell:
$env:TEST_DB_CONNECTION="Host=localhost;Database=dompet_test;Username=postgres;Password=xxx"; dotnet test
```

| Test | Yang dibuktikan |
|------|-----------------|
| `Request_sama_dikirim_dua_kali_saldo_hanya_terpotong_sekali` | Key sama dikirim 2x → 201 lalu 200, saldo terpotong sekali, hanya 1 transaksi |
| `Sepuluh_request_sama_dikirim_bersamaan_saldo_hanya_terpotong_sekali` | 10 request paralel dengan key sama → tepat satu 201, sisanya 200/409 |
| `Transfer_gagal_di_tengah_semua_perubahan_dirollback` | Error disuntikkan setelah saldo diubah → 500, saldo pengirim & penerima utuh, transaksi tercatat FAILED |
| `Banyak_transfer_berbeda_bersamaan_saldo_tidak_pernah_minus` | 5 pembayaran paralel @30.000 dari saldo 100.000 → hanya 3 berhasil, saldo 10.000 |
| `Saldo_tidak_cukup_ditolak_422_dan_saldo_tidak_berubah` | Saldo kurang → 422 |
| `Key_sama_dengan_isi_berbeda_ditolak_422` | Key dipakai ulang untuk nominal lain → 422 |
| `Topup_admin_dengan_key_sama_hanya_menambah_saldo_sekali` | Idempotency juga berlaku untuk top up |
| `Pengguna_biasa_tidak_bisa_memanggil_endpoint_admin_403` | Role USER ditolak di `/admin/*` |
| `Tanpa_token_ditolak_401`, validasi 400/404 | Auth dan validasi input |

## 5. Dokumentasi API

Swagger UI tersedia di `/swagger` (environment Development). Klik **Authorize** dan tempel
token dari `POST /api/v1/auth/login`. Semua endpoint diawali `/api/v1`.

| Method | Path | Role | Header khusus |
|--------|------|------|---------------|
| POST | `/api/v1/auth/login` | Public | – |
| GET | `/api/v1/wallet/me` | User, Admin | – |
| GET | `/api/v1/transaction/me` | User, Admin | – |
| GET | `/api/v1/user/lookup?email=` | User | – |
| POST | `/api/v1/transfers` | User | `Idempotency-Key` (UUID, wajib) |
| POST | `/api/v1/admin/topups` | Admin | `Idempotency-Key` (UUID, wajib) |
| GET | `/api/v1/admin/transactions` | Admin | – |
| GET | `/api/v1/admin/users` | Admin | – |

## Dokumen pendukung

- Dokumen arsitektur (PDF): dikumpulkan terpisah
- Rencana kerja: GitHub Projects [(link di dokumen)](https://github.com/users/Patriciaas/projects/2)
- Video demo: [link di dokumen](https://drive.google.com/file/d/16x91vocOqRx7_28UK5ghulWORNYmaMQC/view?usp=sharing)
