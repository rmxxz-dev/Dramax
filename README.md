# DRAMAX

Platform streaming drama pendek multibahasa dengan antarmuka Bahasa Indonesia.

## Teknologi
Next.js 15, React 19, TypeScript, Tailwind CSS, Supabase Auth/PostgreSQL, Vercel.

## Setup
1. Buat project Supabase dan jalankan seluruh file `supabase/schema.sql` melalui SQL Editor. Untuk project yang sudah pernah menjalankan versi lama, jalankan ulang seluruh file terbaru agar migrasi kolom email dan kontrol akun Owner ikut diterapkan.
2. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di Vercel dan `.env.local`. Tambahkan `SUPABASE_SERVICE_ROLE_KEY` sebagai Environment Variable server-only di Vercel untuk endpoint login username. Jangan pernah memberi awalan `NEXT_PUBLIC_` pada service-role key atau menaruhnya di kode browser.
3. Aktifkan Email provider pada Supabase Authentication. Login Google tidak digunakan pada versi rilis ini.
4. Tambahkan URL callback website `https://DOMAIN/auth/callback` dan URL reset password `https://DOMAIN/reset-password` pada daftar Redirect URLs Supabase.
5. Jalankan `npm install`, `npm run build`, lalu `npm run dev`.

## Fitur aplikasi
Autentikasi email/password, pendaftaran dengan username, login menggunakan email atau username, reset password, katalog, detail drama, pemutar HLS, favorit, riwayat, profil, serta dashboard pengelola untuk katalog dan episode. Dashboard Owner juga memiliki daftar akun, pengaturan role, dan aktivasi Premium manual melalui fungsi database yang dilindungi.

## Owner dan hak akses
Pendaftaran publik selalu membuat akun sebagai `member`; pengguna tidak dapat memilih role istimewa. Buat kedua akun Owner dengan pendaftaran normal dan verifikasi email. Setelah akun Owner pertama dipromosikan dengan aman dari Supabase SQL Editor oleh pemilik project, Owner pertama dapat membuka menu Pengguna dan mempromosikan akun kedua menjadi Owner. Kedua Owner memiliki hak yang setara; dashboard tidak mengizinkan penurunan role akun Owner. Jangan pernah membagikan password atau memasukkan secret ke repository.

Jika perlu promosi Owner pertama, jalankan dari SQL Editor setelah memastikan email akun yang benar:
```sql
update public.profiles
set role = 'owner', updated_at = now()
where lower(email) = lower('EMAIL_OWNER_PERTAMA');
```
Verifikasi hasilnya sebelum logout:
```sql
select email, role, premium_status from public.profiles
where lower(email) = lower('EMAIL_OWNER_PERTAMA');
```

## Video dan keamanan
Pemutar membutuhkan URL HLS yang sah, aktif, dan mendukung CORS. URL playback disimpan terpisah di `episode_streams`; jangan kembalikan kolom URL stream ke tabel `episodes` atau hapus kebijakan RLS tabel stream. Hanya unggah konten yang dimiliki atau memiliki izin distribusi. Konten contoh bukan video berlisensi untuk publikasi.

## Pembayaran Premium (QRIS manual)
Jalankan `supabase/premium_payments.sql` satu kali melalui Supabase SQL Editor setelah `supabase/schema.sql` terbaru sudah diterapkan. Migrasi ini membuat paket Premium, transaksi, bucket QRIS dan bukti pembayaran, kebijakan RLS, serta RPC verifikasi Owner. Owner kemudian mengunggah QRIS dan mengatur paket dari `/admin/premium`. Customer memilih paket, membayar, mengunggah bukti, dan melihat status serta bukti aktivasi di `/payment/[id]` dan `/purchases`. Pembayaran QRIS statis tetap diverifikasi manual oleh Owner; Premium baru aktif setelah RPC persetujuan berhasil. Masa akses dihitung dari durasi paket dan diperpanjang dari sisa masa aktif yang masih berjalan. Kebijakan pemutaran memeriksa tanggal kedaluwarsa sehingga akses terkunci setelah masa Premium habis. Jangan pernah mengaktifkan Premium berdasarkan callback browser.

## SEO, privasi, dan keamanan rilis
Aplikasi menyediakan metadata Open Graph, `sitemap.xml`, `robots.txt`, serta halaman `/privacy` dan `/terms`. Kedua halaman menjelaskan pemrosesan data, pembayaran manual, hak pengguna, aturan konten, dan kanal kontak. Pengelola tetap harus memastikan identitas operator dan seluruh praktik aktual sesuai hukum yang berlaku.

Jalankan `supabase/release_hardening.sql` setelah migrasi Premium dan finalisasi platform. Migrasi ini membatasi bukti pembayaran menjadi privat, membatasi ukuran/jenis file, dan mencabut hak tulis langsung ke tabel transaksi agar semua perubahan pesanan melewati RPC terverifikasi.

## Checklist sebelum peluncuran
- Jalankan `supabase/fix_streaming_permissions.sql` jika project lama masih menampilkan `permission denied for table drama` atau `episodes`.
- Pastikan kedua akun Owner sudah terdaftar dan role-nya `owner`.
- Atur URL callback dan provider Google OAuth di Supabase bila tombol Google ingin digunakan.
- Upload QRIS dan buat paket melalui `/admin/premium`; pembayaran QRIS statis diverifikasi manual.
- Tambahkan metadata, poster, subtitle, dan video HLS yang memiliki izin distribusi.
- Uji alur register, login, reset password, akses Owner, favorit, riwayat, Premium, masa kedaluwarsa, dan pemutaran video pada ponsel.
- Pastikan `SUPABASE_SERVICE_ROLE_KEY` tersedia hanya sebagai Environment Variable server-only di Vercel; jangan pernah commit nilainya atau mengeksposnya ke browser.
- Jalankan `supabase/release_hardening.sql` setelah seluruh migrasi fitur.
- Uji pendaftaran, verifikasi email, login email/username, reset password, akses Member/Premium/Owner, upload bukti, persetujuan transaksi, dan masa kedaluwarsa pada deployment produksi.
- Pastikan setiap drama, poster, video, musik, dan subtitle memiliki izin distribusi sebelum dipublikasikan.
