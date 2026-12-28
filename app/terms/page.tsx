import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Syarat dan Ketentuan",
  description: "Aturan penggunaan layanan streaming DRAMAX dan paket Premium.",
};

const section = "rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6";

export default function TermsPage() {
  return <main className="min-h-screen bg-[#09080f] px-4 py-10 text-white sm:px-6">
    <article className="mx-auto max-w-3xl">
      <Link href="/" className="text-sm text-purple-300 hover:text-white">← Kembali ke DRAMAX</Link>
      <p className="mt-8 text-xs font-semibold tracking-[.25em] text-purple-300">DRAMAX · ATURAN LAYANAN</p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Syarat dan Ketentuan</h1>
      <p className="mt-3 text-sm text-white/55">Berlaku mulai: 28 Desember 2026 · Terakhir diperbarui: 28 Desember 2026</p>
      <p className="mt-6 leading-7 text-white/75">Dengan mendaftar, masuk, membeli Premium, atau menggunakan DRAMAX, kamu menyetujui ketentuan ini dan Kebijakan Privasi. Jika tidak setuju, hentikan penggunaan layanan.</p>
      <div className="mt-8 space-y-4">
        <section className={section}><h2 className="text-lg font-semibold">1. Akun dan keamanan</h2><p className="mt-2 leading-7 text-white/70">Kamu wajib memberikan informasi akun yang benar, menjaga kerahasiaan password, dan bertanggung jawab atas aktivitas melalui akunmu. Jangan membagikan password, kode verifikasi, atau tautan pemulihan. Beri tahu pengelola segera jika ada akses tanpa izin. Pendaftaran publik hanya memperoleh role Member; role pengelola diberikan secara terbatas oleh Owner.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">2. Penggunaan yang dilarang</h2><p className="mt-2 leading-7 text-white/70">Dilarang melakukan penipuan pembayaran, mengganggu atau mencoba menembus sistem, menghindari pembatasan akses, mengakses akun/data orang lain, menggunakan bot atau trafik palsu, mengunggah malware, melakukan scraping yang tidak diizinkan, atau menyebarkan konten dan tautan yang melanggar hukum.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">3. Konten dan hak kekayaan intelektual</h2><p className="mt-2 leading-7 text-white/70">Drama, video, poster, musik, subtitle, merek, dan materi lain dimiliki oleh pemegang hak masing-masing. Pengguna hanya memperoleh izin terbatas untuk menonton melalui layanan, bukan hak untuk mengunduh, merekam, menyalin, menayangkan ulang, atau mendistribusikan materi. Pengelola hanya boleh mempublikasikan konten yang dimiliki atau telah memperoleh izin/hak penggunaan yang diperlukan. Jika kamu pemegang hak dan menduga ada pelanggaran, hubungi <a className="text-purple-300 underline" href="https://wa.me/62895637271470" target="_blank" rel="noreferrer">WhatsApp pengelola</a> atau <a className="text-purple-300 underline" href="https://t.me/rmxxz02" target="_blank" rel="noreferrer">Telegram Owner</a> dengan tautan konten dan bukti pendukung. Konten dapat dibatasi selama peninjauan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">4. Paket Premium dan pembayaran</h2><p className="mt-2 leading-7 text-white/70">Harga, masa berlaku, dan ketentuan promo yang berlaku ditampilkan di halaman Premium saat pemesanan. Harga promo hanya berlaku jika akun dinyatakan memenuhi syarat oleh sistem. Pembayaran manual harus sesuai nominal dan tujuan yang ditampilkan pada halaman transaksi. Unggah bukti pembayaran yang benar; pesanan berstatus menunggu sampai Owner memeriksanya. Premium baru aktif setelah persetujuan berhasil tercatat di akun. Masa berlaku mengikuti tanggal kedaluwarsa yang ditampilkan pada profil atau riwayat pembelian. Jangan melakukan transfer jika nominal atau tujuan pembayaran tidak sesuai. Untuk pembayaran ganda, salah transfer, atau kendala verifikasi, hubungi pengelola dengan ID transaksi. Penanganan pengembalian dana mengikuti pemeriksaan kasus dan ketentuan hukum yang berlaku.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">5. Ketersediaan dan perubahan layanan</h2><p className="mt-2 leading-7 text-white/70">Pemutaran dapat dipengaruhi koneksi internet, perangkat, sumber video, dan layanan pihak ketiga. DRAMAX tidak menjamin layanan selalu tersedia tanpa gangguan. Katalog, fitur, harga, atau metode pembayaran dapat berubah. Jika perubahan berdampak pada transaksi yang sudah dibayar, pengguna dapat menghubungi pengelola untuk peninjauan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">6. Penangguhan akun</h2><p className="mt-2 leading-7 text-white/70">Pengelola dapat membatasi atau menangguhkan akun jika terdapat indikasi penipuan, pelanggaran hak cipta, penyalahgunaan pembayaran, gangguan keamanan, atau pelanggaran ketentuan. Pengguna dapat menghubungi pengelola untuk meminta peninjauan keputusan.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">7. Batas tanggung jawab</h2><p className="mt-2 leading-7 text-white/70">Sejauh diizinkan hukum, pengelola tidak bertanggung jawab atas gangguan yang disebabkan jaringan, perangkat, atau penyedia pihak ketiga di luar kendali wajar pengelola. Ketentuan ini tidak menghapus hak konsumen atau tanggung jawab yang tidak dapat dikecualikan menurut hukum yang berlaku.</p></section>
        <section className={section}><h2 className="text-lg font-semibold">8. Perubahan ketentuan dan kontak</h2><p className="mt-2 leading-7 text-white/70">Ketentuan dapat diperbarui dan versi terbaru ditampilkan pada halaman ini. Pertanyaan, keluhan, permintaan bantuan, atau laporan hak cipta dapat disampaikan melalui <a className="text-purple-300 underline" href="https://wa.me/62895637271470" target="_blank" rel="noreferrer">WhatsApp DRAMAX</a> atau <a className="text-purple-300 underline" href="https://t.me/rmxxz02" target="_blank" rel="noreferrer">Telegram Owner</a>.</p></section>
      </div>
      <p className="mt-8 text-sm leading-6 text-white/45">Ketentuan ini adalah aturan operasional awal dan bukan nasihat hukum. Pastikan identitas pihak pengelola, izin distribusi seluruh konten, dan kewajiban perlindungan konsumen telah ditinjau sebelum layanan dipromosikan secara luas.</p>
    </article>
  </main>;
}
