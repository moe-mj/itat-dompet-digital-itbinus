# Checklist Testing - Kesesuaian dengan Soal (Tema B)

Isi kolom **Hasil** (✅ / ❌ + catatan) saat menguji. Jalankan backend \& frontend sesuai README,
dengan `VITE\_DEMO\_MODE=false`.

Database pengujian: Supabase (berisi data percobaan tim), 10 Des 2026.
Karena database tidak kosong, hasil dicek dari selisih saldo sebelum dan sesudah tes.

## A. Test otomatis

|No|Langkah|Harapan|Hasil|
|-|-|-|-|
|A1|`dotnet test` dari folder root|Semua test lulus (hijau)|✅ 19/19 lulus (9 Des 2026)|
|A2|Screenshot hasil `dotnet test`|Dipakai di dokumen \& video|✅|

## B. Fitur wajib

|No|Fitur (soal)|Langkah|Harapan|Hasil|
|-|-|-|-|-|
|B1|Login 2 role|Login `admin@gmail.com` lalu `mahasiswa@gmail.com`|Keduanya masuk; menu berbeda|✅|
|B2|Menu sesuai role|Login sebagai mahasiswa|Menu **Pengguna** \& tombol **Top Up** tidak muncul|✅ hanya Ringkasan \& Aktivitas|
|B3|Admin top up|Admin → Top Up → `mahasiswa@gmail.com` Rp50.000 → Konfirmasi|Toast berhasil; transaksi TOPUP muncul|✅ toast muncul, aktivitas admin 16 → 17|
|B4|User lihat saldo|Login mahasiswa|Saldo = saldo seed + top up B3|✅ Rp60.000 → Rp110.000 (saldo awal dari data percobaan tim)|
|B5|User transfer|Transfer ke `kantin@gmail.com` Rp15.000|Saldo berkurang 15.000; muncul di riwayat|✅ Rp110.000 → Rp95.000|
|B6|Riwayat user|Menu Aktivitas (mahasiswa)|Hanya transaksi miliknya|✅ mahasiswa 14, kantin 7, admin 18 (semua)|
|B7|Penerima melihat|Login kantin|Saldo bertambah; transaksi masuk tercatat|✅ Rp166.000 → Rp181.000|
|B8|Admin lihat semua|Login admin → Aktivitas|Semua transaksi semua user|✅ transfer B5 terlihat di admin|

## C. Kasus khusus

|No|Skenario|Langkah|Harapan|Hasil|
|-|-|-|-|-|
|C1|Klik dua kali (UI)|Di konfirmasi, klik "Konfirmasi \& Kirim" berkali-kali cepat|Tombol disabled, hanya 1 transaksi|✅ diklik 5x, Rp95.000 → Rp85.000 (terpotong sekali)|
|C2|Sinyal lemah|DevTools → Network → throttling **Slow 3G**, lakukan transfer|Tetap 1 transaksi, saldo terpotong sekali|✅ throttling 3G + klik berulang, Rp85.000 → Rp80.000|
|C3|Request ganda (API)|Swagger: `POST /transfers` 2x dengan **Idempotency-Key sama**|Pertama 201, kedua 200 (body sama), saldo terpotong sekali|✅ Dijalankan 2x dengan key berbeda.<br />Percobaan 1: request kedua 200 (body \& createdAt sama), saldo Rp80.000 → Rp75.000 (screenshot 201 tidak tersimpan).<br />Percobaan 2: 201 lalu 200 (body sama), saldo Rp75.000 → Rp70.000. Keduanya terpotong sekali.|
|C4|Key sama, isi beda|Ulang C3 dengan key sama tapi nominal beda|422 "Key sudah dipakai untuk permintaan yang berbeda"|✅ saldo tetap Rp70.000|
|C5|Saldo tidak cukup|Swagger: transfer melebihi saldo|422 "Saldo tidak cukup", saldo tetap|✅ 422, saldo tetap Rp70.000, transaksi tercatat Gagal|
|C6|Gagal di tengah|Dibuktikan lewat test `Transfer\_gagal\_di\_tengah\_...`|500, saldo utuh, status FAILED|✅ dibuktikan oleh automated test `Transfer\_gagal\_di\_tengah\_semua\_perubahan\_dirollback` (dotnet test 19/19 lulus)|
|C7|Tanpa key|Swagger: `POST /transfers` tanpa header|400|✅ "Header Idempotency-Key wajib diisi dengan UUID yang valid"|

## D. Keamanan \& validasi

|No|Skenario|Harapan|Hasil|
|-|-|-|-|
|D1|Token mahasiswa ke `GET /admin/users`|403|✅|
|D2|Tanpa token ke `GET /wallet/me`|401|✅|
|D3|Login password salah|401, pesan tampil jelas di UI|✅ "Email atau password salah"|
|D4|Transfer ke email tidak terdaftar|404 "Penerima tidak ditemukan" tampil di UI|✅|
|D5|Transfer ke diri sendiri|Ditolak dengan pesan jelas|✅ "Transfer tidak dapat dilakukan ke akun sendiri."|
|D6|Backend dimatikan, frontend dibuka|Pesan "Tidak dapat terhubung ke server"|✅ (pesan masih teknis, lihat temuan UI)|

## E. Pengumpulan (cek sebelum submit)

|No|Item|Hasil|
|-|-|-|
|E1|Extract ZIP ke folder baru → jalankan sesuai README → berhasil||
|E2|ZIP berisi `appsettings.Development.json` (tidak ada di repo)||
|E3|Tidak ada password/API key di repository (cek `git log -p`)||
|E4|Link GitHub, board, dan video bisa dibuka tanpa minta akses||
|E5|Commit terakhir sebelum deadline, isi ZIP = commit terakhir||



