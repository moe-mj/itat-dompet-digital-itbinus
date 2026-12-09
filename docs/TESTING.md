# Checklist Testing - Kesesuaian dengan Soal (Tema B)

Isi kolom **Hasil** (✅ / ❌ + catatan) saat menguji. Jalankan backend & frontend sesuai README,
dengan `VITE_DEMO_MODE=false`.

## A. Test otomatis

| No | Langkah | Harapan | Hasil |
|----|---------|---------|-------|
| A1 | `dotnet test` dari folder root | Semua test lulus (hijau) | |
| A2 | Screenshot hasil `dotnet test` | Dipakai di dokumen & video | |

## B. Fitur wajib

| No | Fitur (soal) | Langkah | Harapan | Hasil |
|----|--------------|---------|---------|-------|
| B1 | Login 2 role | Login `admin@gmail.com` lalu `mahasiswa@gmail.com` | Keduanya masuk; menu berbeda | |
| B2 | Menu sesuai role | Login sebagai mahasiswa | Menu **Pengguna** & tombol **Top Up** tidak muncul | |
| B3 | Admin top up | Admin → Top Up → `mahasiswa@gmail.com` Rp50.000 → Konfirmasi | Toast berhasil; transaksi TOPUP muncul | |
| B4 | User lihat saldo | Login mahasiswa | Saldo = saldo seed + top up B3 | |
| B5 | User transfer | Transfer ke `kantin@gmail.com` Rp15.000 | Saldo berkurang 15.000; muncul di riwayat | |
| B6 | Riwayat user | Menu Aktivitas (mahasiswa) | Hanya transaksi miliknya | |
| B7 | Penerima melihat | Login kantin | Saldo bertambah; transaksi masuk tercatat | |
| B8 | Admin lihat semua | Login admin → Aktivitas | Semua transaksi semua user | |

## C. Kasus khusus

| No | Skenario | Langkah | Harapan | Hasil |
|----|----------|---------|---------|-------|
| C1 | Klik dua kali (UI) | Di konfirmasi, klik "Konfirmasi & Kirim" berkali-kali cepat | Tombol disabled, hanya 1 transaksi | |
| C2 | Sinyal lemah | DevTools → Network → throttling **Slow 3G**, lakukan transfer | Tetap 1 transaksi, saldo terpotong sekali | |
| C3 | Request ganda (API) | Swagger: `POST /transfers` 2x dengan **Idempotency-Key sama** | Pertama 201, kedua 200 (body sama), saldo terpotong sekali | |
| C4 | Key sama, isi beda | Ulang C3 dengan key sama tapi nominal beda | 422 "Key sudah dipakai untuk permintaan yang berbeda" | |
| C5 | Saldo tidak cukup | Swagger: transfer melebihi saldo | 422 "Saldo tidak cukup", saldo tetap | |
| C6 | Gagal di tengah | Dibuktikan lewat test `Transfer_gagal_di_tengah_...` | 500, saldo utuh, status FAILED | |
| C7 | Tanpa key | Swagger: `POST /transfers` tanpa header | 400 | |

## D. Keamanan & validasi

| No | Skenario | Harapan | Hasil |
|----|----------|---------|-------|
| D1 | Token mahasiswa ke `GET /admin/users` | 403 | |
| D2 | Tanpa token ke `GET /wallet/me` | 401 | |
| D3 | Login password salah | 401, pesan tampil jelas di UI | |
| D4 | Transfer ke email tidak terdaftar | 404 "Penerima tidak ditemukan" tampil di UI | |
| D5 | Transfer ke diri sendiri | Ditolak dengan pesan jelas | |
| D6 | Backend dimatikan, frontend dibuka | Pesan "Tidak dapat terhubung ke server" | |

## E. Pengumpulan (cek sebelum submit)

| No | Item | Hasil |
|----|------|-------|
| E1 | Extract ZIP ke folder baru → jalankan sesuai README → berhasil | |
| E2 | ZIP berisi `appsettings.Development.json` (tidak ada di repo) | |
| E3 | Tidak ada password/API key di repository (cek `git log -p`) | |
| E4 | Link GitHub, board, dan video bisa dibuka tanpa minta akses | |
| E5 | Commit terakhir sebelum deadline, isi ZIP = commit terakhir | |
