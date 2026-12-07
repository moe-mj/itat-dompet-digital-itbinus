# BiPay Frontend

Frontend dompet digital kampus untuk mahasiswa, kantin, dan admin.

Built with React, TypeScript, Vite, dan Tailwind CSS v4.

## Fitur

- Login demo dan login melalui backend
- Ringkasan saldo dan arus kas berdasarkan tanggal
- Transfer saldo ke mahasiswa atau kantin
- Top up saldo oleh admin
- Riwayat transaksi dengan pencarian dan filter
- Ekspor riwayat ke CSV
- Manajemen akun mahasiswa dan kantin untuk admin
- Loading, empty, error, dan confirmation state
- Responsive layout untuk desktop, tablet, dan mobile
- Keyboard navigation dan focus state

## Persyaratan

- Node.js 20.19+ atau 22.12+
- npm
- Backend BiPay untuk API mode

## Instalasi

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Buka `http://localhost:5173`.

## Mode demo

Mode demo tidak membutuhkan backend. Data simulasi tersimpan di `localStorage` browser.

```env
VITE_DEMO_MODE=true
VITE_API_BASE_URL=https://localhost:7216/api/v1
```

## Mode API

```env
VITE_DEMO_MODE=false
VITE_API_BASE_URL=https://localhost:7216/api/v1
```

Jalankan backend:

```powershell
cd backend
dotnet run --launch-profile https
```

Lalu jalankan frontend dari folder `frontend`:

```powershell
npm run dev
```

Credential development diberikan oleh tim backend. Jangan menyimpan credential production di README atau file frontend.

Jika HTTPS lokal ditolak browser, buka `https://localhost:7216/swagger` lalu izinkan development certificate.
Pastikan backend sudah berjalan dan konfigurasi koneksi database serta JWT development sudah tersedia.

## Environment

| Variable | Fungsi |
| --- | --- |
| `VITE_DEMO_MODE` | `true` memakai data lokal, `false` memakai backend |
| `VITE_API_BASE_URL` | Base URL API tanpa trailing slash |

Semua variable `VITE_*` masuk ke bundle browser. Jangan menyimpan API secret, password server, token, atau JWT signing key di dalamnya.

## Struktur sumber

```text
src/
├── components/   Komponen bersama dan dialog
├── data/         Data serta simulasi demo
├── lib/          API adapter dan helper domain
├── pages/        Login, overview, activity, users
├── styles/       Style komponen
├── types/        Type lintas fitur
├── App.tsx       State dan komposisi aplikasi
└── main.tsx      Entry point React
```

Request backend dikelola di `src/lib/walletApi.ts`. Komponen tidak memanggil `fetch` langsung.

## Endpoint API

- `POST /auth/login`
- `GET /wallet/me`
- `GET /transaction/me`
- `GET /admin/transactions`
- `GET /admin/users`
- `GET /user/lookup?email=...`
- `POST /transfers`
- `POST /admin/topups`

Endpoint terlindungi memakai header `Authorization: Bearer <token>`. Request pembayaran memakai `Idempotency-Key`.

Backend mengizinkan origin development `http://localhost:5173` melalui CORS.

## Pemeriksaan

```powershell
npm run lint
npm run build
npm run preview
```

## Keamanan

- Otorisasi wajib ditegakkan backend.
- Jangan commit `.env.local`, password, token, atau secret.
- Token API disimpan sementara di `sessionStorage`.
