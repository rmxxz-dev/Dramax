# DRAMAX

Platform streaming drama pendek multibahasa dengan antarmuka Bahasa Indonesia.

## Teknologi
Next.js 15, React 19, TypeScript, Tailwind CSS, Supabase Auth/PostgreSQL, Vercel.

## Setup
1. Buat project Supabase dan jalankan seluruh file `supabase/schema.sql` melalui SQL Editor. Untuk project yang sudah pernah menjalankan versi lama, jalankan ulang seluruh file terbaru agar migrasi kolom email dan kontrol akun Owner ikut diterapkan.
2. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di Vercel dan `.env.local`. Gunakan Publishable/anon key, jangan gunakan service-role key pada browser.
3. Aktifkan Email provider dan Google provider pada Supabase Authentication.
4. Tambahkan URL callback website `https://DOMAIN/auth/callback` dan URL reset password `https://DOMAIN/reset-password` pada daftar Redirect URLs Supabase.
5. Jalankan `npm install`, `npm run build`, lalu `npm run dev`.

## Fitur aplikasi
Autentikasi email/password, pendaftaran, Google OAuth, reset password, katalog, detail drama, pemutar HLS, favorit, riwayat, profil, serta dashboard pengelola untuk katalog dan episode. Dashboard Owner juga memiliki daftar akun, pengaturan role, dan aktivasi Premium manual melalui fungsi database yang dilindungi.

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

## Sebelum peluncuran publik
Sediakan metadata/poster/video/subtitle berlisensi, konfigurasi Google OAuth, kebijakan privasi dan syarat layanan, payment gateway, serta lakukan pengujian end-to-end. Jangan pernah commit secret, password, database URL privat, atau service-role key.
