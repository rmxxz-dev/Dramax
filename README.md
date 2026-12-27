# DRAMAX

Platform streaming drama pendek multibahasa dengan antarmuka Bahasa Indonesia.

## Teknologi
Next.js 15, React 19, TypeScript, Tailwind CSS, Supabase Auth/PostgreSQL, Vercel.

## Setup
1. Buat project Supabase dan jalankan seluruh file supabase/schema.sql melalui SQL Editor.
2. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di Vercel dan .env.local.
3. Aktifkan Email provider dan Google provider pada Supabase Authentication.
4. Tambahkan URL callback https://DOMAIN/auth/callback pada daftar Redirect URLs Supabase.
5. Jalankan npm install, npm run build, lalu npm run dev.

## Catatan fitur dan keamanan
Login email/password, pendaftaran, Google OAuth, reset password, katalog, detail drama, daftar episode, favorit, profil, dan dashboard pengelolaan dasar telah disiapkan pada kode.
Schema menggunakan Row Level Security. Jalankan ulang seluruh `supabase/schema.sql` setelah perubahan terbaru agar tabel `episode_streams` dibuat. Migrasi ini memindahkan URL HLS dari tabel episode ke tabel stream yang dilindungi RLS, sehingga URL episode Premium tidak dapat dibaca oleh akun Free. Role Owner tidak bisa dipilih saat pendaftaran. Dua akun Owner awal hanya boleh dipromosikan oleh administrator project melalui SQL Editor setelah akun terdaftar dan email diverifikasi.
Pemutar membutuhkan URL HLS yang sah, aktif, dan mendukung CORS. URL playback disimpan terpisah di `episode_streams`; jangan mengembalikan kolom URL stream ke tabel `episodes` atau menghapus kebijakan RLS tabel stream. Hanya unggah konten yang dimiliki atau memiliki izin distribusi.
Pembayaran Premium belum terhubung ke payment gateway. Jangan aktifkan status Premium dari browser; implementasikan melalui webhook server tepercaya.
Katalog saat ini masih berupa konten contoh. Metadata, poster, video, subtitle, lisensi, syarat layanan, dan kebijakan privasi harus disediakan sebelum peluncuran publik.
Jangan pernah commit secret atau service-role key.
