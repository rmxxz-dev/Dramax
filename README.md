# DRAMAX

Platform streaming drama pendek multibahasa dengan antarmuka berbahasa Indonesia.

## Teknologi
- Next.js 15 + TypeScript
- React 19
- Supabase Auth + PostgreSQL (integrasi backend dalam tahap konfigurasi)
- Vercel deployment

## Menjalankan lokal
1. Install Node.js 20.9+.
2. Jalankan `npm install`.
3. Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase.
4. Jalankan `npm run dev`.

## Catatan status
Antarmuka awal, halaman beranda, halaman autentikasi awal, dan kerangka dashboard telah dibuat. Data katalog saat ini adalah konten contoh untuk preview, bukan katalog berlisensi atau data produksi. Autentikasi, database, streaming, pembayaran, dan kontrol akses harus dikonfigurasi serta diuji sebelum peluncuran publik.

## Keamanan
Jangan pernah menaruh Supabase service-role key di browser atau commit file rahasia. Gunakan environment variables di hosting.
