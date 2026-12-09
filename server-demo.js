/* ============================================================
   SERVER-DEMO.JS — Server demo ringan untuk Digital Turbine.ink
   ------------------------------------------------------------
   • Tanpa dependensi eksternal — cukup Node.js 18+
   • Jalankan:  node server-demo.js
   • Port ubah: PORT=8080 node server-demo.js  (atau set env PORT)
   • Data demo tersimpan di berkas demo-db.json (di folder ini)
   • Semua perangkat yang membuka demo ini akan tersinkron,
     karena data tersimpan di SERVER, bukan di browser.
   • Ini berkas DEMO — bukan untuk produksi.
   ============================================================ */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = parseInt(process.env.PORT, 10) || 8900;
const ROOT = __dirname;
const DB_FILE = path.join(ROOT, 'demo-db.json');

// ============================================================
// Database demo (satu berkas JSON — mudah dibackup/dihapus)
// ============================================================
function dbBaru() {
    return {
        akun: [
            { username: 'pemain-demo', password: 'demo123', nama: 'Pemain Demo', demo: true, dibuat: new Date().toISOString() },
            { username: 'budi', password: 'demo123', nama: 'Budi Panelis', demo: true, dibuat: new Date().toISOString() }
        ],
        admin: [
            { username: 'superadmin', password: 'admin123', role: 'Super Admin' },
            { username: 'admin-demo', password: 'demo123', role: 'Admin' },
            { username: 'cs-demo', password: 'demo123', role: 'Layanan Pelanggan' }
        ],
        urutan: {}, kode: {}, kodeTerpakai: {},
        saldo: { 'pemain-demo': 5000, budi: 3000 },
        riwayat: {}, misi: {}, tier_aktif: {}, urutan_tingkatan: {}, potongan: {}, tarik: {}, bank: {},
        dihapus: [], daftarPending: {}, sandiPending: {}, captcha: {}, potongan: {}, log_aktivitas: [], konten: {}
    };
}
let db;
try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    const contoh = dbBaru();
    for (const k in contoh) if (db[k] === undefined) db[k] = contoh[k];
} catch (e) { db = dbBaru(); simpanDb(); }
function simpanDb() {
    try { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); } catch (e) { /* abaikan */ }
}

const TIER_BONUS = { 'Panelis Pemula': 10, 'Panelis Aktif': 15, 'Panelis Andal': 20, 'Panelis Senior': 25, 'Panelis Elite': 35 };
const TIER_SOAL = { 'Panelis Pemula': 17, 'Panelis Aktif': 24, 'Panelis Andal': 18, 'Panelis Senior': 25, 'Panelis Elite': 25 };

function jstr(v) { return String(v === undefined || v === null ? '' : v).trim(); }
function jint(v) { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; }
function waktu() { return new Date().toLocaleString('id-ID'); }

function kirimJson(res, status, obj) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
}

// ============================================================
// Endpoint API demo — perilaku sama dengan server asli
// ============================================================
// ===== Verifikasi manusia (captcha server) =====
const CAPTCHA_AZ = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function captchaTiketValid(tiket) {
    if (!tiket) return false;
    const now = Date.now();
    for (const k in db.captcha) {
        const c = db.captcha[k];
        if (now - (c.dibuat || 0) > 15 * 60 * 1000) { delete db.captcha[k]; continue; }
        if (c.lulus && c.tiket === String(tiket)) { delete db.captcha[k]; return true; }   // sekali pakai
    }
    return false;
}
function captchaBuat() {
    const now = Date.now();
    for (const k in db.captcha) { if (now - (db.captcha[k].dibuat || 0) > 10 * 60 * 1000) delete db.captcha[k]; }
    let kode = '';
    for (let i = 0; i < 5; i++) kode += CAPTCHA_AZ[Math.floor(Math.random() * CAPTCHA_AZ.length)];
    const id = require('crypto').randomBytes(12).toString('hex');
    db.captcha[id] = { kode: kode, dibuat: now };
    let huruf = '';
    for (let i = 0; i < kode.length; i++) {
        const x = 20 + i * 42 + Math.floor(Math.random() * 10);
        const y = 46 + Math.floor(Math.random() * 12);
        const rot = (Math.random() * 44 - 22).toFixed(1);
        const warna = ['#ff8b23', '#00c2ff', '#6a3bff', '#1d8a53', '#d64550'][Math.floor(Math.random() * 5)];
        huruf += '<text x="' + x + '" y="' + y + '" font-size="36" font-weight="700" fill="' + warna + '" transform="rotate(' + rot + ' ' + x + ' ' + y + ')">' + kode[i] + '</text>';
    }
    let garis = '';
    for (let i = 0; i < 5; i++) {
        garis += '<line x1="' + Math.floor(Math.random() * 220) + '" y1="' + Math.floor(Math.random() * 70) + '" x2="' + Math.floor(Math.random() * 220) + '" y2="' + Math.floor(Math.random() * 70) + '" stroke="#8892b0" stroke-width="1" opacity="0.55"/>';
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="70" viewBox="0 0 220 70"><rect width="220" height="70" fill="#f4f6ff" rx="10"/>' + garis + huruf + '</svg>';
    return { id: id, svg: svg };
}

const API = {
    'GET /api/publik': (p) => ({ s: 200, j: { urutan: db.urutan || {}, tier_aktif: db.tier_aktif || {}, urutan_tingkatan: db.urutan_tingkatan || {} } }),
    'GET /api/data': () => ({ s: 200, j: db }),
    'GET /api/konten': () => ({ s: 200, j: { syarat: db.konten.syarat || '', tanggal: db.konten.tanggal || '', privasi: db.konten.privasi || '', tanggalPrivasi: db.konten.tanggalPrivasi || '', poin: db.konten.poin || '', tanggalPoin: db.konten.tanggalPoin || '' } }),
    'GET /api/admin-akun': () => ({ s: 200, j: { akun: db.admin.map(a => ({ username: a.username, role: a.role })) } }),
    'POST /api/saldo-saya': (p) => ({ s: 200, j: { ok: true, saldo: jint(db.saldo[jstr(p.username)]) } }),
    'POST /api/bank-simpan': (p) => {
        const u = jstr(p.username);
        const bank = jstr(p.bank), norek = jstr(p.norek), nama = jstr(p.nama);
        if (!u || !bank || !norek || !nama) return { s: 400, j: { ok: false, pesan: 'Lengkapi semua data bank' } };
        if (!db.bank) db.bank = {};
        db.bank[u.toLowerCase()] = { bank: bank, norek: norek, nama: nama, waktu: new Date().toISOString() };
        return { s: 200, j: { ok: true, bank: db.bank[u.toLowerCase()] } };
    },
    'POST /api/tarik-ajukan': (p) => {
        const u = jstr(p.username), jumlah = jint(p.jumlah);
        if (!u || !jumlah) return { s: 400, j: { ok: false, pesan: 'Data tidak lengkap' } };
        if (jumlah < 10) return { s: 200, j: { ok: false, pesan: 'Penarikan minimal 10 poin' } };
        const sekarang = jint(db.saldo[u]);
        if (sekarang < jumlah) return { s: 200, j: { ok: false, pesan: 'Saldo poin tidak cukup', saldo: sekarang } };
        if (!db.bank || !db.bank[u.toLowerCase()]) return { s: 200, j: { ok: false, pesan: 'Ikat akun bank dulu sebelum mengajukan penarikan' } };
        if (!db.tarik) db.tarik = {};
        if (!Array.isArray(db.tarik[u])) db.tarik[u] = [];
        const bk = db.bank[u.toLowerCase()];
        const idT = 'TRK-' + Date.now().toString(36).toUpperCase();
        db.tarik[u].unshift({ id: idT, jumlah: jumlah, status: 'menunggu', waktu: waktu(), bank: bk.bank, norek: bk.norek, nama: bk.nama });
        db.saldo[u] = sekarang - jumlah;
        if (!db.riwayatPoin) db.riwayatPoin = [];
        db.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: 'Penarikan poin (ditahan)', jumlah: '-' + jumlah, saldo: db.saldo[u], ket: idT + ' → ' + bk.bank });
        return { s: 200, j: { ok: true, id: idT, saldo: db.saldo[u] } };
    },
    'POST /api/tarik-saya': (p) => {
        const u = jstr(p.username).toLowerCase();
        return { s: 200, j: { ok: true, bank: (db.bank && db.bank[u]) || null, daftar: (db.tarik && db.tarik[u]) ? db.tarik[u].slice(0, 20) : [] } };
    },
    'POST /api/tarik-terima': (p) => {
        const u = jstr(p.username), idA = jstr(p.id);
        const arr = (db.tarik && db.tarik[u]) || [];
        const r = arr.filter(function(x) { return x.id === idA; })[0];
        if (!r) return { s: 404, j: { ok: false, pesan: 'Permintaan tidak ditemukan' } };
        if (r.status !== 'menunggu') return { s: 200, j: { ok: false, pesan: 'Permintaan sudah diproses' } };
        r.status = 'diterima'; r.waktuProses = waktu();
        return { s: 200, j: { ok: true } };
    },
    'POST /api/tarik-tolak': (p) => {
        const u = jstr(p.username), idA = jstr(p.id);
        const arr = (db.tarik && db.tarik[u]) || [];
        const r = arr.filter(function(x) { return x.id === idA; })[0];
        if (!r) return { s: 404, j: { ok: false, pesan: 'Permintaan tidak ditemukan' } };
        if (r.status !== 'menunggu') return { s: 200, j: { ok: false, pesan: 'Permintaan sudah diproses' } };
        r.status = 'ditolak'; r.waktuProses = waktu();
        db.saldo[u] = jint(db.saldo[u]) + r.jumlah;   // kembalikan poin ditahan
        if (!db.riwayatPoin) db.riwayatPoin = [];
        db.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: 'Penarikan ditolak (dikembalikan)', jumlah: '+' + r.jumlah, saldo: db.saldo[u], ket: idA + ' oleh admin' });
        return { s: 200, j: { ok: true, saldo: db.saldo[u] } };
    },
    'POST /api/riwayat-poin': (p) => {
        const u = jstr(p.username);
        const daftar = (db.riwayatPoin || []).filter(function(r) { return r.username === u; }).slice(0, 60);
        return { s: 200, j: { ok: true, daftar: daftar } };
    },
    'GET /api/captcha-baru': () => {
        const c = captchaBuat();
        return { s: 200, j: { ok: true, id: c.id, svg: c.svg } };
    },
    'GET /api/gateway-lihat': () => ({ s: 200, j: { smtp: { host: '', port: '', user: '', dari: '', passAda: false }, fonnte: { tokenAda: false }, demo: true } }),
    'GET /api/log-lihat': () => ({ s: 200, j: { ok: true, logs: db.log_aktivitas || [] } }),

    'POST /api/admin-login': (p) => {
        const u = jstr(p.username).toLowerCase();
        const a = db.admin.find(x => x.username.toLowerCase() === u);
        if (!a || String(p.password || '') !== a.password) return { s: 200, j: { ok: false, pesan: 'Nama pengguna atau kata sandi salah' } };
        return { s: 200, j: { ok: true, akun: { username: a.username, role: a.role } } };
    },
    'POST /api/admin-akun-simpan': (p) => {
        const lama = jstr(p.akunLama), baru = p.akun || {}, u = jstr(baru.username);
        if (!u || !baru.role) return { s: 400, j: { ok: false, pesan: 'Data tidak lengkap' } };
        const idx = db.admin.findIndex(x => x.username.toLowerCase() === lama.toLowerCase());
        const dup = db.admin.findIndex(x => x.username.toLowerCase() === u.toLowerCase());
        if (dup >= 0 && dup !== idx) return { s: 409, j: { ok: false, pesan: 'Nama pengguna sudah dipakai' } };
        const entri = { username: u, password: jstr(baru.password) || (idx >= 0 ? db.admin[idx].password : ''), role: String(baru.role) };
        if (idx >= 0) db.admin[idx] = entri; else db.admin.push(entri);
        return { s: 200, j: { ok: true } };
    },
    'POST /api/admin-akun-hapus': (p) => {
        const u = jstr(p.username).toLowerCase();
        db.admin = db.admin.filter(x => x.username.toLowerCase() !== u);
        return { s: 200, j: { ok: true } };
    },
    'POST /api/login': (p) => {
        if (!captchaTiketValid(p.tiket)) return { s: 403, j: { ok: false, pesan: 'Verifikasi manusia diperlukan', perluCaptcha: true } };
        const u = jstr(p.username).toLowerCase();
        const a = db.akun.find(x => x.username.toLowerCase() === u);
        if (!a || String(p.password || '') !== (a.password || '')) return { s: 200, j: { ok: false, pesan: 'Nama pengguna atau kata sandi salah' } };
        return { s: 200, j: { ok: true, akun: { username: a.username, nama: a.nama || a.username, demo: !!a.demo } } };
    },
    'POST /api/akun-daftar': (p) => {
        const u = jstr(p.username);
        if (!u || !p.password) return { s: 400, j: { ok: false, pesan: 'Data tidak lengkap' } };
        const idx = db.akun.findIndex(a => a.username.toLowerCase() === u.toLowerCase());
        const nisan = (db.dihapus || []).some(x => x.toLowerCase() === u.toLowerCase());
        if (idx >= 0 && !nisan) return { s: 409, j: { ok: false, pesan: 'Nama pengguna sudah dipakai' } };
        const entri = { username: u, password: String(p.password || ''), nama: jstr(p.nama) || u, dibuat: idx >= 0 ? db.akun[idx].dibuat : new Date().toISOString() };
        if (idx >= 0) db.akun[idx] = entri; else db.akun.push(entri);
        db.dihapus = (db.dihapus || []).filter(x => x.toLowerCase() !== u.toLowerCase());
        return { s: 200, j: { ok: true, daftarUlang: idx >= 0 } };
    },
    'POST /api/akun-hapus': (p) => {
        const u = jstr(p.username);
        db.akun = db.akun.filter(a => a.username.toLowerCase() !== u.toLowerCase());
        delete db.urutan[u]; delete db.saldo[u]; delete db.riwayat[u]; delete db.misi[u];
        if (!db.dihapus) db.dihapus = [];
        if (!db.dihapus.some(x => x.toLowerCase() === u.toLowerCase())) db.dihapus.push(u);
        return { s: 200, j: { ok: true } };
    },

    // ===== Pendaftaran OTP (mode demo: kode dikembalikan utk ditampilkan) =====
    'POST /api/daftar-mulai': (p) => {
        if (!captchaTiketValid(p.tiket)) return { s: 403, j: { ok: false, pesan: 'Verifikasi manusia diperlukan', perluCaptcha: true } };
        const u = jstr(p.username), nama = jstr(p.nama), sandi = String(p.password || '');
        const email = jstr(p.email).toLowerCase();
        let hp = jstr(p.hp).replace(/[^0-9+]/g, '');
        if (hp.charAt(0) === '+') hp = hp.slice(1);
        if (hp.charAt(0) === '0') hp = '62' + hp.slice(1);
        if (nama.length < 2) return { s: 400, j: { ok: false, pesan: 'Isi nama lengkap Anda' } };
        if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(u)) return { s: 400, j: { ok: false, pesan: 'Nama pengguna: 3-20 karakter (huruf/angka/titik/garis/underscore)' } };
        if (sandi.length < 6) return { s: 400, j: { ok: false, pesan: 'Kata sandi minimal 6 karakter' } };
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { s: 400, j: { ok: false, pesan: 'Alamat email tidak valid' } };
        if (!/^[0-9]{9,16}$/.test(hp)) return { s: 400, j: { ok: false, pesan: 'Nomor HP tidak valid (contoh: 081234567890)' } };
        if (db.akun.some(a => a.username.toLowerCase() === u.toLowerCase())) return { s: 409, j: { ok: false, pesan: 'Nama pengguna sudah dipakai' } };
        const now = Date.now();
        for (const k in db.daftarPending) {
            const r0 = db.daftarPending[k];
            const sama = k === u.toLowerCase() || r0.email === email || r0.hp === hp;
            if (sama && now - (r0.terakhirKirim || 0) < 55000)
                return { s: 429, j: { ok: false, pesan: 'Tunggu ' + Math.ceil((55000 - (now - (r0.terakhirKirim || 0))) / 1000) + ' detik lagi sebelum kirim ulang' } };
        }
        db.daftarPending[u.toLowerCase()] = {
            username: u, nama: nama, password: sandi, email: email, hp: hp,
            otpEmail: String(Math.floor(100000 + Math.random() * 900000)),
            otpHp: String(Math.floor(100000 + Math.random() * 900000)),
            kedaluwarsa: now + 5 * 60 * 1000, terakhirKirim: now, percobaan: 0
        };
        const r = db.daftarPending[u.toLowerCase()];
        return { s: 200, j: { ok: true, demoEmail: true, demoHp: true, otpEmailDemo: r.otpEmail, otpHpDemo: r.otpHp } };
    },
    'POST /api/daftar-kirim-ulang': (p) => {
        const r = db.daftarPending[jstr(p.username).toLowerCase()];
        if (!r) return { s: 404, j: { ok: false, pesan: 'Pendaftaran tidak ditemukan — ulangi dari awal' } };
        const tunggu = 55000 - (Date.now() - r.terakhirKirim);
        if (tunggu > 0) return { s: 429, j: { ok: false, pesan: 'Tunggu ' + Math.ceil(tunggu / 1000) + ' detik lagi' } };
        r.otpEmail = String(Math.floor(100000 + Math.random() * 900000));
        r.otpHp = String(Math.floor(100000 + Math.random() * 900000));
        r.kedaluwarsa = Date.now() + 5 * 60 * 1000;
        r.terakhirKirim = Date.now();
        return { s: 200, j: { ok: true, demoEmail: true, demoHp: true, otpEmailDemo: r.otpEmail, otpHpDemo: r.otpHp } };
    },
    'POST /api/daftar-verifikasi': (p) => {
        const r = db.daftarPending[jstr(p.username).toLowerCase()];
        if (!r) return { s: 404, j: { ok: false, pesan: 'Pendaftaran tidak ditemukan — ulangi dari awal' } };
        if (Date.now() > r.kedaluwarsa) { delete db.daftarPending[r.username.toLowerCase()]; return { s: 410, j: { ok: false, pesan: 'OTP kedaluwarsa — ulangi pendaftaran' } }; }
        const salahE = jstr(p.otpEmail) !== r.otpEmail, salahH = jstr(p.otpHp) !== r.otpHp;
        if (salahE || salahH) {
            r.percobaan = (r.percobaan || 0) + 1;
            if (r.percobaan >= 5) { delete db.daftarPending[r.username.toLowerCase()]; return { s: 429, j: { ok: false, pesan: 'Terlalu banyak percobaan salah — ulangi pendaftaran dari awal' } }; }
            const mana = salahE && salahH ? 'Email & HP' : (salahE ? 'Email' : 'HP');
            return { s: 400, j: { ok: false, pesan: 'Kode OTP ' + mana + ' salah (sisa ' + (5 - r.percobaan) + ' percobaan)' } };
        }
        db.dihapus = (db.dihapus || []).filter(x => x.toLowerCase() !== r.username.toLowerCase());
        const idx = db.akun.findIndex(a => a.username.toLowerCase() === r.username.toLowerCase());
        const akunBaru = { username: r.username, password: r.password, nama: r.nama, email: r.email, hp: r.hp, emailTerverifikasi: true, hpTerverifikasi: true, demo: false, dibuat: new Date().toISOString() };
        if (idx >= 0) db.akun[idx] = akunBaru; else db.akun.push(akunBaru);
        delete db.daftarPending[r.username.toLowerCase()];
        return { s: 200, j: { ok: true, akun: { username: akunBaru.username, nama: akunBaru.nama } } };
    },

    // ===== Saldo & kode top-up =====
    'POST /api/saldo-panelis': (p) => {
        const u = jstr(p.username), biaya = Math.max(1, Math.min(999999, jint(p.biaya)));
        if (!u || !biaya) return { s: 400, j: { ok: false, pesan: 'Data tidak lengkap' } };
        const sekarang = jint(db.saldo[u]);
        if (sekarang < biaya) return { s: 200, j: { ok: false, pesan: 'Saldo poin tidak cukup', butuh: biaya, saldo: sekarang } };
        const tierS = (db.misi[u] && db.misi[u].tier) || 'Panelis Pemula';
        db.saldo[u] = sekarang - biaya;
        if (!db.potongan) db.potongan = {};
        if (!db.potongan[u]) db.potongan[u] = {};
        db.potongan[u][tierS] = (parseInt(db.potongan[u][tierS], 10) || 0) + biaya;
        if (!db.riwayatPoin) db.riwayatPoin = [];
        db.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: 'Potong survey', jumlah: '-' + biaya, saldo: db.saldo[u], ket: 'Tingkatan ' + tierS });
        return { s: 200, j: { ok: true, potong: biaya, saldo: db.saldo[u], tier: tierS } };
    },
    'POST /api/saldo-ubah': (p) => {
        const u = jstr(p.username), delta = jint(p.delta);
        if (!u || !delta) return { s: 400, j: { ok: false, pesan: 'Data tidak lengkap' } };
        const sekarang = jint(db.saldo[u]);
        db.saldo[u] = Math.max(0, sekarang + delta);
        if (!db.riwayatPoin) db.riwayatPoin = [];
        db.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: delta > 0 ? 'Tambah oleh admin' : 'Kurangi oleh admin', jumlah: (delta > 0 ? '+' : '−') + Math.abs(db.saldo[u] - sekarang), saldo: db.saldo[u], ket: 'Panel admin' });
        return { s: 200, j: { ok: true, saldo: db.saldo[u], sebelum: sekarang, berubah: Math.abs(db.saldo[u] - sekarang) } };
    },
    'POST /api/saldo-set': (p) => {
        const u = jstr(p.username);
        if (!u) return { s: 400, j: { ok: false } };
        db.saldo[u] = Math.max(0, jint(p.nilai));
        return { s: 200, j: { ok: true } };
    },
    'POST /api/kode-buat': (p) => {
        const kode = jstr(p.kode);
        if (!kode) return { s: 400, j: { ok: false, pesan: 'Kode tidak boleh kosong' } };
        if (db.kode[kode]) return { s: 409, j: { ok: false, pesan: 'Kode sudah terdaftar' } };
        db.kode[kode] = { amount: jint(p.amount), user: jstr(p.user), tipe: p.tipe || 'tambah', status: 'aktif', dibuat: new Date().toISOString() };
        return { s: 200, j: { ok: true } };
    },
    'POST /api/kode-pakai': (p) => {
        const kode = jstr(p.kode), oleh = jstr(p.username || p.oleh);
        if (!kode || !oleh) return { s: 400, j: { ok: false, pesan: 'Data tidak lengkap' } };
        const reg = db.kode[kode];
        if (reg) {
            if (reg.status === 'dipakai') return { s: 200, j: { ok: false, pesan: 'Kode sudah pernah dipakai — hanya berlaku 1 kali!', sudah: true } };
            const amt = jint(reg.amount), tipe = reg.tipe || 'tambah';
            const sekarang = jint(db.saldo[oleh]);
            if (tipe === 'kurangi' && sekarang < amt) return { s: 200, j: { ok: false, pesan: 'Saldo penerima tidak cukup untuk dipotong ' + amt + ' poin' } };
            if (p.konfirmasi) {
                db.saldo[oleh] = (tipe === 'kurangi') ? (sekarang - amt) : (sekarang + amt);
                reg.status = 'dipakai'; reg.dipakaiOleh = oleh; reg.dipakaiWaktu = new Date().toISOString();
                db.kodeTerpakai[kode] = { oleh: oleh, waktu: reg.dipakaiWaktu };
            }
            return { s: 200, j: { ok: true, tipe: tipe, amount: amt, saldo: jint(db.saldo[oleh]), konfirmasi: p.konfirmasi === true } };
        }
        if (db.kodeTerpakai[kode]) return { s: 200, j: { ok: false, pesan: 'Kode sudah pernah dipakai — hanya berlaku 1 kali!', sudah: true } };
        let amtL = 0;
        const mL = /^DT-([0-9A-Z]{4})-/.exec(kode);
        if (mL) amtL = parseInt(mL[1], 36) || 0;
        if (p.konfirmasi) {
            db.kodeTerpakai[kode] = { oleh: oleh, waktu: new Date().toISOString() };
            db.saldo[oleh] = jint(db.saldo[oleh]) + amtL;
        }
        return { s: 200, j: { ok: true, tipe: 'tambah', amount: amtL, saldo: jint(db.saldo[oleh]), konfirmasi: p.konfirmasi === true } };
    },

    // ===== Penugasan, tingkatan, riwayat, misi =====
    'POST /api/user-urutan': (p) => {
        const u = jstr(p.username);
        if (!u) return { s: 400, j: { ok: false } };
        if (p.hapus) delete db.urutan[u]; else db.urutan[u] = p.asg || {};
        return { s: 200, j: { ok: true } };
    },
    'POST /api/user-sandi': (p) => {
        const u = jstr(p.username), baru = String(p.sandiBaru || '');
        if (!u || baru.length < 6) return { s: 400, j: { ok: false, pesan: 'Kata sandi minimal 6 karakter' } };
        const a = db.akun.find(x => x.username.toLowerCase() === u.toLowerCase());
        if (!a) return { s: 404, j: { ok: false, pesan: 'User tidak ada' } };
        a.password = baru;
        return { s: 200, j: { ok: true } };
    },
    'POST /api/tier-aktif': (p) => {
        const t = jstr(p.tier);
        if (!t) return { s: 400, j: { ok: false } };
        if (p.nonaktif) delete db.tier_aktif[t]; else db.tier_aktif[t] = true;
        return { s: 200, j: { ok: true } };
    },
    'POST /api/urutan-tingkatan': (p) => {
        const t = jstr(p.tier);
        if (!t || !Array.isArray(p.seq)) return { s: 400, j: { ok: false } };
        db.urutan_tingkatan[t] = p.seq;
        return { s: 200, j: { ok: true } };
    },
    'POST /api/riwayat-tambah': (p) => {
        const u = jstr(p.username), e = p.entri || {};
        if (!u) return { s: 400, j: { ok: false } };
        if (!db.riwayat[u]) db.riwayat[u] = [];
        db.riwayat[u].unshift({ label: jstr(e.label), ok: e.ok !== false, tier: jstr(e.tier), waktu: jstr(e.waktu) || waktu(), tanggal: jstr(e.tanggal) });
        db.riwayat[u] = db.riwayat[u].slice(0, 200);
        return { s: 200, j: { ok: true } };
    },
    'POST /api/riwayat-hapus': (p) => {
        const u = jstr(p.username);
        if (!u) return { s: 400, j: { ok: false } };
        delete db.riwayat[u];
        return { s: 200, j: { ok: true } };
    },
    'POST /api/riwayat-tukar-bersih': () => { db.kodeTerpakai = {}; return { s: 200, j: { ok: true } }; },
    'POST /api/misi-set': (p) => {
        const u = jstr(p.username);
        if (!u) return { s: 400, j: { ok: false } };
        if (!p.misi) { delete db.misi[u]; return { s: 200, j: { ok: true } }; }
        const soal = TIER_SOAL[p.misi.tier];
        if (!soal) return { s: 400, j: { ok: false, pesan: 'Tingkatan tidak dikenal' } };
        db.misi[u] = { tier: String(p.misi.tier), emoji: jstr(p.misi.emoji).slice(0, 8),
            step: Math.max(0, Math.min(jint(p.misi.step), soal - 1)),
            wins: Math.max(0, Math.min(jint(p.misi.wins), soal)) };
        return { s: 200, j: { ok: true } };
    },

    // ===== Konten, gateway, log =====
    'POST /api/konten-simpan': (p) => {
        const tgl = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
        if (typeof p.syarat === 'string') { db.konten.syarat = p.syarat; db.konten.tanggal = jstr(p.tanggal) || tgl; }
        if (typeof p.privasi === 'string') { db.konten.privasi = p.privasi; db.konten.tanggalPrivasi = jstr(p.tanggalPrivasi) || tgl; }
        if (typeof p.poin === 'string') { db.konten.poin = p.poin; db.konten.tanggalPoin = jstr(p.tanggalPoin) || tgl; }
        return { s: 200, j: { ok: true } };
    },
    'POST /api/tier-selesai': (p) => {
        const u = jstr(p.username), tier = jstr(p.tier);
        const soal = TIER_SOAL[tier];
        if (!u || !soal) return { s: 400, j: { ok: false, pesan: 'Data tidak lengkap / tingkatan tidak dikenal' } };
        const dipakai = parseInt((db.potongan[u] && db.potongan[u][tier]) || 0, 10);
        const bonus = TIER_BONUS[tier] !== undefined ? TIER_BONUS[tier] : 10;
        const keuntungan = Math.round(dipakai * bonus / 100);
        const dibayar = dipakai + keuntungan;
        const sekarang = jint(db.saldo[u]);
        db.saldo[u] = sekarang + dibayar;
        if (db.potongan[u]) delete db.potongan[u][tier];
        if (db.misi) delete db.misi[u];
        db.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: 'Pembayaran tingkatan', jumlah: '+' + dibayar, saldo: db.saldo[u], ket: tier });
        return { s: 200, j: { ok: true, selesai: true, tier: tier, dipakai: dipakai, keuntungan: keuntungan, dibayar: dibayar, bonus: bonus, saldo: db.saldo[u] } };
    },
    'POST /api/gateway-simpan': () => ({ s: 200, j: { ok: true, demo: true } }),
    'POST /api/captcha-cek': (p) => {
        const baris = db.captcha[String(p.id || '')];
        if (!baris || baris.lulus) return { s: 400, j: { ok: false, pesan: 'Captcha tidak valid — ambil kode baru', perluCaptcha: true } };
        if (Date.now() - baris.dibuat > 10 * 60 * 1000) { delete db.captcha[p.id]; return { s: 400, j: { ok: false, pesan: 'Captcha kedaluwarsa — ambil kode baru', perluCaptcha: true } }; }
        if (String(p.jawab || '').trim().toUpperCase() !== String(baris.kode).toUpperCase()) {
            delete db.captcha[p.id];
            return { s: 400, j: { ok: false, pesan: 'Kode verifikasi salah — ambil kode baru', perluCaptcha: true } };
        }
        const tiket = require('crypto').randomBytes(16).toString('hex');
        db.captcha[p.id] = { lulus: 1, tiket: tiket, dibuat: Date.now() };
        return { s: 200, j: { ok: true, tiket: tiket } };
    },
    'POST /api/log-tambah': (p) => {
        const actor = jstr(p.actor) || 'sistem', action = jstr(p.action);
        if (!action) return { s: 400, j: { ok: false } };
        db.log_aktivitas.unshift({ waktu: waktu(), actor: actor, action: action });
        db.log_aktivitas = db.log_aktivitas.slice(0, 1000);
        return { s: 200, j: { ok: true } };
    },
    'POST /api/log-hapus': () => { db.log_aktivitas = []; return { s: 200, j: { ok: true } }; }
};

// ============================================================
// Penyajian berkas statis (untuk halaman demo)
// ============================================================
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
const TERLARANG = ['/.git', '/node_modules', '/.env'];
const EKST_TERLARANG = ['.bat', '.zip'];

// ===== Pelindung proses: server tidak boleh mati karena URL/permintaan aneh =====
process.on('uncaughtException', function (err) {
    console.error('[DILINDUNGI] Error tidak tertangani (server tetap hidup):', err && err.message);
});
process.on('unhandledRejection', function (err) {
    console.error('[DILINDUNGI] Promise ditolak (server tetap hidup):', err && err.message);
});

http.createServer((req, res) => {
    // Decode aman: URL dengan encoding rusak tidak boleh merusak proses
    let urlPath;
    try {
        urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    } catch (e) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('400 - URL tidak valid');
    }
    if (urlPath === '/') urlPath = '/index.html';
    if (urlPath === '/Admin' || urlPath === '/Admin/') urlPath = '/Admin/index.html';
    // Terima juga huruf kecil: /admin → /Admin/
    if (urlPath === '/admin' || urlPath === '/admin/') {
        res.writeHead(301, { Location: '/Admin/' });
        return res.end();
    }

    // ===== API =====
    if (urlPath.indexOf('/api/') === 0) {
        const kunci = req.method + ' ' + urlPath;
        const fn = API[kunci];
        if (!fn) return kirimJson(res, 404, { ok: false, pesan: 'API tidak dikenal (demo)' });
        if (req.method === 'GET') {
            const h = fn({});
            simpanDb();
            return kirimJson(res, h.s, h.j);
        }
        let body = '';
        req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
        req.on('end', () => {
            let p = {};
            try { p = JSON.parse(body || '{}'); } catch (e) { p = {}; }
            const h = fn(p);
            simpanDb();
            kirimJson(res, h.s, h.j);
        });
        return;
    }

    // ===== Berkas statis =====
    const norm = path.normalize(urlPath).replace(/\\/g, '/').toLowerCase();
    if (TERLARANG.some(t => norm === t || norm.startsWith(t)) || EKST_TERLARANG.some(e => norm.endsWith(e))) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('403 - Dilarang');
    }
    let filePath = path.join(ROOT, path.normalize(urlPath));
    if (!filePath.startsWith(ROOT)) {
        res.writeHead(403);
        return res.end('403 - Dilarang');
    }
    try { if (fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html'); } catch (e) { /* lanjut */ }
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            return res.end('404 - File tidak ditemukan: ' + urlPath);
        }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        res.end(data);
    });
}).on('clientError', function (err, socket) {
    // Klien buruk jangan sampai merusak server
    try { if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch (e) { /* abaikan */ }
}).listen(PORT, () => {
    console.log('');
    console.log('==============================================');
    console.log('  SERVER DEMO Digital Turbine.ink BERJALAN');
    console.log('  Lokal    : http://localhost:' + PORT);
    console.log('  Panel    : http://localhost:' + PORT + '/Admin/');
    console.log('  Perangkat lain (Wi-Fi sama): http://' + alamatLokal() + ':' + PORT);
    console.log('----------------------------------------------');
    console.log('  Akun demo — Admin: admin-demo/demo123 | CS: cs-demo/demo123');
    console.log('  Super Admin: superadmin/admin123 | User: pemain-demo/demo123');
    console.log('  Data demo tersimpan di: demo-db.json (bisa dihapus untuk reset)');
    console.log('  Tekan Ctrl+C untuk mematikan server.');
    console.log('==============================================');
});

function alamatLokal() {
    try {
        const os = require('os');
        const nic = Object.values(os.networkInterfaces()).flat().find(i => i && i.family === 'IPv4' && !i.internal);
        return nic ? nic.address : 'localhost';
    } catch (e) { return 'localhost'; }
}
