============================================================
 PANDUAN DEMO — Digital Turbine.com (versi GitHub Pages)
============================================================

Folder ini khusus untuk DEMO ke klien di GitHub Pages.
Semua "data" (akun, poin, survey, log) tersimpan di browser
masing-masing pengunjung (localStorage) — TIDAK memakai
server asli, TIDAK mengirim email/WhatsApp sungguhan.

------------------------------------------------------------
1. CARA MENGUNGGAH KE GITHUB
------------------------------------------------------------
a. Buat repositori baru di GitHub (mis. "digital-turbine-demo"),
   bisa Public atau Private+GitHub Pro.
b. Unggah SELURUH isi folder ini ke repositori (bukan foldernya,
   tapi isinya — index.html harus di root repo).
   Cara cepat via web: upload file satu per satu, atau via Git:
     git init
     git add .
     git commit -m "Demo Digital Turbine.com"
     git branch -M main
     git remote add origin https://github.com/USERNAME/digital-turbine-demo.git
     git push -u origin main
c. Aktifkan GitHub Pages:
   Settings → Pages → Source: "Deploy from a branch" → Branch: main / (root) → Save
d. Tunggu 1-3 menit, lalu buka:
   https://USERNAME.github.io/digital-turbine-demo/

Catatan: berkas demo-api.js WAJIB ikut — itulah "server demo"-nya.
Berkas .nojekyll juga jangan dihapus.

------------------------------------------------------------
1b. MODE SINKRON (disarankan untuk demo ke klien!)
------------------------------------------------------------
Secara bawaan demo GitHub Pages menyimpan data per browser —
akun yang didaftar di PC lain TIDAK muncul di panel admin Anda.

Solusi: jalankan server demo (butuh Node.js di komputer):
     node server-demo.js
lalu buka http://localhost:8900 — data tersimpan di SERVER
(berkas demo-db.json), sehingga:
  • Akun yang didaftar dari HP/PC lain LANGSUNG MUNCUL di
    Manajemen User
  • Luncurkan survey dari HP, dikerjakan di PC — nyambung
  • Livechat user ↔ CS antar perangkat jadi nyata

Untuk diakses lintas perangkat, jalankan di sebuah komputer yang
selalu menyala dan buka portnya (atau terowongan seperti localtunnel):
     lt --port 8900

Halaman demo OTOMATIS memakai server bila tersedia, dan kembali
ke mode per-browser (GitHub Pages) bila server tidak ada —
tanpa perlu mengubah apa pun.

------------------------------------------------------------
2. AKUN DEMO (kredensial untuk klien)
------------------------------------------------------------
PANEL ADMIN   : https://.../Admin/
  - Super Admin : superadmin / admin123
  - Admin       : admin-demo / demo123
  - CS          : cs-demo / demo123

HALAMAN USER  : https://.../login.html
  - User        : pemain-demo / demo123
  - User        : budi / demo123
  - Atau daftar akun baru → kode OTP ditampilkan di layar (mode demo)

------------------------------------------------------------
3. ALUR DEMO YANG DISARANKAN UNTUK KLIEN
------------------------------------------------------------
1) Buka halaman utama → jelaskan Tingkatan Panelis & sponsor
2) Daftar/login sebagai user → pilih tingkatan
3) Di panel admin (akun Admin), buka Manajemen User → tombol
   "Luncurkan" di samping nama user
4) Kembali ke halaman user → survey aktif → kerjakan survey
5) Tunjukkan poin bertambah (keuntungan sesuai tingkatan)
6) Di panel admin: Top-Up Poin → buat kode → tukarkan di halaman user
7) Tunjukkan menu Log (terpisah per akun admin) & Livechat CS
8) Halaman cara-kerja.html, faq.html, syarat & ketentuan, dll

------------------------------------------------------------
4. BATASAN VERSI DEMO (jangan dijanjikan ke klien)
------------------------------------------------------------
- Data TIDAK tersimpan antar perangkat/antar browser —
  tiap browser punya "database demo"-nya sendiri.
- Email & WhatsApp OTP TIDAK dikirim sungguhan (kode tampil di layar).
- Livechat hanya nyata bila CS & user dibuka di browser yang SAMA.
- Untuk versi produksi (server asli + hosting + domain), gunakan
  paket "Digital-Turbine-Siap-Unggah.zip" dari folder proyek.

============================================================
 Digital Turbine.com — berkas demo, bukan untuk produksi
============================================================
