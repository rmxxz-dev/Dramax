import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Cara DRAMAX mengelola informasi akun, tontonan, dan pembayaran pengguna.",
};

const section = "rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6";

export default function PrivacyPage() {
  return <main className="min-h-screen bg-[#09080f] px-4 py-10 text-white sm:px-6">
    <article className="mx-auto max-w-3xl">
      <Link href="/" className="text-sm text-purple-300 hover:text-white">← Kembali ke DRAMAX</Link>
      <p className="mt-8 text-xs font-semibold tracking-[.25em] text-purple-300">DRAMAX · INFORMASI PENGGUNA</p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Kebijakan Privasi</h1>
      <p className="mt-3 text-sm text-white/55">Berlaku mulai: 28 Desember 2026 · Terakhir diperbarui: 28 Desember 2026</p>
      <p className="mt-6 leading-7 text-white/75">Kebijakan ini menjelaskan bagaimana pengelola DRAMAX memproses informasi ketika kamu membuat akun, menjelajahi katalog, menonton drama, menghubungi pengelola, atau membeli akses Premium. Dengan menggunakan layanan, kamu memahami praktik yang dijelaskan di halaman ini.</p>
      <div className="mt-8 space-y-4">
        <section className={section}><h2 className="text-lg font-semibold">1. Pengelola dan kontak</h2><p className="mt-2 leading-7 text-white/70">DRAMAX dikelola oleh tim/pengelola DRAMAX melalui situs dramax-sjn8.vercel.app. Untuk pertanyaan privasi, koreksi data, permintaan penghapusan akun, atau keluhan, hubungi pengelola melalui <a className="text-purple-300 underline" href="https://wa.me/62895637271470" target="_blank" rel="noreferrer">WhatsApp DRAMAX</a> atau <a className="text-purple-300 underline" href="https://t.me/rmxxz02" target="_blank" rel="noreferrer">Telegram Owner</a>. Sertakan username dan alamat email akun; jangan pernah mengirim password atau kode verifikasi.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">2. Informasi yang diproses</h2><p className="mt-2 leading-7 text-white/70">Informasi dapat mencakup alamat email, username, ID akun, nama tampilan, foto profil, role dan status Premium; drama favorit, riwayat tontonan, progres episode, dan aktivitas penggunaan fitur; serta data pesanan seperti paket, nominal, status pembayaran, waktu transaksi, dan bukti pembayaran yang kamu unggah. Penyedia hosting dan autentikasi juga dapat memproses data teknis seperti alamat IP, informasi perangkat/peramban, cookie sesi, dan log keamanan untuk menjalankan serta melindungi layanan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">3. Tujuan pemrosesan</h2><p className="mt-2 leading-7 text-white/70">Data digunakan untuk membuat dan mengamankan akun, memverifikasi login, menampilkan profil, menyimpan favorit dan progres tontonan, menyediakan pemutaran video, memproses dan memeriksa pembayaran Premium, mengirim pemberitahuan terkait transaksi, mencegah penyalahgunaan, menangani laporan, serta memelihara dan meningkatkan layanan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">4. Penyedia layanan dan pengungkapan</h2><p className="mt-2 leading-7 text-white/70">DRAMAX menggunakan Supabase untuk autentikasi, database, dan penyimpanan file serta Vercel untuk hosting aplikasi. Data yang diperlukan dapat diproses oleh penyedia tersebut untuk menjalankan layanan, sesuai ketentuan dan kebijakan privasi mereka. Data tidak dijual oleh pengelola DRAMAX. Bukti pembayaran hanya dapat diakses oleh pemilik transaksi dan pengelola yang berwenang. Informasi dapat diungkapkan jika diwajibkan oleh hukum atau diperlukan untuk menangani penyalahgunaan dan melindungi keamanan layanan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">5. Penyimpanan dan keamanan</h2><p className="mt-2 leading-7 text-white/70">Data disimpan selama diperlukan untuk menyediakan akun, riwayat transaksi, keamanan, dan kebutuhan operasional atau hukum yang berlaku. Pengelola menerapkan pembatasan akses berbasis akun dan kebijakan database/penyimpanan. Tidak ada sistem yang dapat dijamin aman sepenuhnya; gunakan password unik, jaga kerahasiaannya, dan segera hubungi pengelola jika menduga akun diakses pihak lain.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">6. Hak dan permintaan pengguna</h2><p className="mt-2 leading-7 text-white/70">Kamu dapat menghubungi pengelola untuk meminta informasi mengenai data akun, memperbaiki data yang tidak akurat, menarik persetujuan jika relevan, atau meminta penghapusan akun/data. Pengelola dapat meminta verifikasi kepemilikan akun sebelum memproses permintaan. Sebagian catatan transaksi atau keamanan mungkin perlu disimpan apabila diwajibkan atau diizinkan oleh hukum. Penghapusan akun dapat menghilangkan akses, favorit, dan riwayat tontonan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">7. Anak dan konten</h2><p className="mt-2 leading-7 text-white/70">Layanan tidak ditujukan untuk anak yang belum memenuhi batas usia yang berlaku. Orang tua/wali yang mengetahui anak memberikan data tanpa izin dapat menghubungi pengelola untuk meminta peninjauan dan penghapusan yang sesuai. Pengguna harus memperhatikan label dan keterangan usia pada konten.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">8. Perubahan kebijakan</h2><p className="mt-2 leading-7 text-white/70">Kebijakan dapat diperbarui ketika fitur, penyedia layanan, atau kewajiban hukum berubah. Versi terbaru dan tanggal pembaruan akan ditampilkan pada halaman ini. Jika perubahan berdampak penting, pengelola akan berupaya memberikan pemberitahuan melalui layanan.</p></section>
      </div>
      <p className="mt-8 text-sm leading-6 text-white/45">Kebijakan ini merupakan informasi operasional DRAMAX, bukan pendapat atau jaminan kepatuhan hukum. Pengelola perlu memastikan identitas pihak yang bertanggung jawab dan praktik aktual layanan telah ditinjau sesuai peraturan perlindungan data yang berlaku.</p>
    </article>
  </main>;
}
