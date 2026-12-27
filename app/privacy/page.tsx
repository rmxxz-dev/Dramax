import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Kebijakan Privasi", description: "Informasi tentang data yang digunakan DRAMAX." };

const section = "rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6";
export default function PrivacyPage() {
  return <main className="min-h-screen bg-[#09080f] px-4 py-10 text-white sm:px-6">
    <article className="mx-auto max-w-3xl">
      <Link href="/" className="text-sm text-purple-300 hover:text-white">← Kembali ke DRAMAX</Link>
      <p className="mt-8 text-xs font-semibold tracking-[.25em] text-purple-300">DRAMAX · INFORMASI PENGGUNA</p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Kebijakan Privasi</h1>
      <p className="mt-3 text-sm text-white/55">Terakhir diperbarui: 27 Desember 2026</p>
      <p className="mt-6 leading-7 text-white/75">Kebijakan ini menjelaskan secara ringkas bagaimana DRAMAX menggunakan informasi saat kamu membuat akun, menjelajahi katalog, menonton drama, atau membeli akses Premium.</p>
      <div className="mt-8 space-y-4">
        <section className={section}><h2 className="text-lg font-semibold">1. Informasi yang digunakan</h2><p className="mt-2 leading-7 text-white/70">DRAMAX dapat memproses alamat email, identitas akun, nama tampilan, avatar, role dan status langganan, daftar favorit, riwayat tontonan serta progres episode. Jika kamu membeli Premium, kami juga menyimpan detail pesanan dan bukti pembayaran yang kamu kirimkan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">2. Tujuan penggunaan</h2><p className="mt-2 leading-7 text-white/70">Informasi digunakan untuk menyediakan login, menjaga keamanan akun, menampilkan profil, menyimpan favorit dan progres tontonan, mengelola langganan, memverifikasi pembayaran secara manual, serta memperbaiki layanan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">3. Penyimpanan dan penyedia layanan</h2><p className="mt-2 leading-7 text-white/70">DRAMAX menggunakan layanan infrastruktur pihak ketiga seperti Supabase untuk autentikasi dan penyimpanan data serta Vercel untuk hosting aplikasi. Penyedia tersebut memproses data sesuai layanan dan kebijakan mereka masing-masing.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">4. Keamanan dan akses</h2><p className="mt-2 leading-7 text-white/70">Kami menerapkan pembatasan akses akun dan kebijakan database untuk melindungi data. Bukti pembayaran disimpan di area privat dan hanya dapat diakses oleh pemilik transaksi serta pengelola yang berwenang. Jangan membagikan kata sandi atau kode verifikasi kepada siapa pun.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">5. Masa penyimpanan dan penghapusan</h2><p className="mt-2 leading-7 text-white/70">Data disimpan selama diperlukan untuk menjalankan akun, riwayat transaksi, keamanan, dan kewajiban operasional. Permintaan koreksi atau penghapusan dapat diajukan kepada pengelola DRAMAX. Penghapusan data tertentu dapat memengaruhi akses akun atau riwayat transaksi.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">6. Anak dan konten</h2><p className="mt-2 leading-7 text-white/70">DRAMAX bukan layanan yang ditujukan untuk anak tanpa pendampingan orang tua. Pengelola harus memberi label dan membatasi konten sesuai usia serta ketentuan yang berlaku.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">7. Perubahan kebijakan</h2><p className="mt-2 leading-7 text-white/70">Kebijakan dapat diperbarui ketika fitur atau praktik pengelolaan data berubah. Versi terbaru akan ditampilkan pada halaman ini.</p></section>
      </div>
      <p className="mt-8 text-sm leading-6 text-white/45">Catatan: sebelum DRAMAX dibuka untuk publik, pemilik layanan perlu menambahkan identitas dan kontak resmi pengelola, meninjau kesesuaian kebijakan dengan praktik aktual, serta memastikan persyaratan hukum yang berlaku telah dipenuhi.</p>
    </article>
  </main>;
}
