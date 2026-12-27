import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Syarat dan Ketentuan", description: "Syarat penggunaan layanan DRAMAX." };

const section = "rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6";
export default function TermsPage() {
  return <main className="min-h-screen bg-[#09080f] px-4 py-10 text-white sm:px-6">
    <article className="mx-auto max-w-3xl">
      <Link href="/" className="text-sm text-purple-300 hover:text-white">← Kembali ke DRAMAX</Link>
      <p className="mt-8 text-xs font-semibold tracking-[.25em] text-purple-300">DRAMAX · ATURAN LAYANAN</p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Syarat dan Ketentuan</h1>
      <p className="mt-3 text-sm text-white/55">Terakhir diperbarui: 27 Desember 2026</p>
      <p className="mt-6 leading-7 text-white/75">Dengan membuat akun atau menggunakan DRAMAX, kamu menyetujui aturan penggunaan berikut. Jika tidak setuju, hentikan penggunaan layanan.</p>
      <div className="mt-8 space-y-4">
        <section className={section}><h2 className="text-lg font-semibold">1. Akun pengguna</h2><p className="mt-2 leading-7 text-white/70">Kamu bertanggung jawab menjaga kerahasiaan kata sandi, memastikan informasi akun benar, dan memberi tahu pengelola jika ada penggunaan akun tanpa izin. Satu pengguna tidak boleh menyalahgunakan akun atau mencoba mengakses akun orang lain.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">2. Penggunaan yang diperbolehkan</h2><p className="mt-2 leading-7 text-white/70">Gunakan layanan untuk tujuan yang sah. Dilarang mengganggu sistem, mencoba melewati pembatasan akses, mengunggah kode berbahaya, melakukan penipuan pembayaran, atau menyalin maupun menyebarkan konten tanpa hak.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">3. Konten dan hak cipta</h2><p className="mt-2 leading-7 text-white/70">Seluruh drama, gambar, musik, subtitle, dan materi lain tetap menjadi milik pemegang hak masing-masing. DRAMAX hanya boleh menayangkan materi yang memiliki izin atau dasar penggunaan yang sah. Pengguna tidak memperoleh hak kepemilikan atas konten karena menontonnya.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">4. Paket Premium dan pembayaran</h2><p className="mt-2 leading-7 text-white/70">Harga, durasi, dan ketersediaan paket ditampilkan pada halaman Premium. Untuk pembayaran QRIS manual, pesanan baru diproses setelah bukti pembayaran dikirim dan diperiksa pengelola. Status Premium aktif setelah persetujuan berhasil tercatat. Masa akses mengikuti durasi paket dan berakhir sesuai tanggal kedaluwarsa yang tercatat. Jangan mengirim bukti pembayaran palsu.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">5. Ketersediaan layanan</h2><p className="mt-2 leading-7 text-white/70">Akses dapat terganggu karena pemeliharaan, gangguan jaringan, penyedia hosting, atau penyedia video. DRAMAX tidak menjamin layanan selalu tersedia tanpa gangguan. Pengelola dapat memperbaiki, mengubah, atau menghentikan fitur dengan pemberitahuan yang wajar bila memungkinkan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">6. Penangguhan akun</h2><p className="mt-2 leading-7 text-white/70">Pengelola dapat membatasi atau menangguhkan akun jika ditemukan pelanggaran, aktivitas mencurigakan, penyalahgunaan pembayaran, atau risiko keamanan. Keputusan harus ditangani secara wajar dan sesuai ketentuan yang berlaku.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">7. Perubahan ketentuan</h2><p className="mt-2 leading-7 text-white/70">Ketentuan dapat diperbarui mengikuti perubahan fitur atau aturan. Penggunaan layanan setelah perubahan ditampilkan berarti kamu menggunakan layanan berdasarkan versi terbaru.</p></section>
      </div>
      <p className="mt-8 text-sm leading-6 text-white/45">Catatan: ini adalah draf operasional awal, bukan nasihat hukum. Sebelum peluncuran publik, pemilik DRAMAX perlu meninjau ketentuan ini, menambahkan identitas dan kontak resmi, serta meminta pemeriksaan hukum yang sesuai.</p>
    </article>
  </main>;
}
