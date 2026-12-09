/* ============================================================
   DEMO-API.JS — Simulasi server untuk demo di GitHub Pages
   Digital Turbine.ink — versi DEMO (tanpa server asli)
   ------------------------------------------------------------
   Semua data tersimpan di localStorage browser ("database demo").
   TIDAK untuk produksi: di versi asli, data tersimpan di server.
   ============================================================ */
(function () {
    'use strict';

    var KUNCI_DB = 'dt_demo_db_v1';

    // ===== Bentuk database — sama seperti data/demo-data.json =====
    function dbBaru() {
        return {
            akun: [
                { username: 'pemain-demo', password: 'demo123', nama: 'Pemain Demo', demo: true, dibuat: new Date().toISOString() },
                { username: 'budi', password: 'demo123', nama: 'Budi Panelis', demo: true, dibuat: new Date().toISOString() }
            ],
            urutan: {},            // penugasan survey per user + status luncur
            kode: {},              // kode top-up terdaftar
            kodeTerpakai: {},
            saldo: { 'pemain-demo': 5000, 'budi': 3000 },
            riwayat: {},
            misi: {},
            tier_aktif: {},
            urutan_tingkatan: {},
            dihapus: [],
            daftarPending: {},
            potongan: {},
            tarik: {},
            bank: {},
            log_aktivitas: []
        };
    }

    function baca() {
        try {
            var d = JSON.parse(localStorage.getItem(KUNCI_DB));
            if (!d || typeof d !== 'object') return dbBaru();
            var b = dbBaru();
            for (var k in b) if (d[k] === undefined) d[k] = b[k];
            return d;
        } catch (e) { return dbBaru(); }
    }
    function tulis(d) {
        try { localStorage.setItem(KUNCI_DB, JSON.stringify(d)); } catch (e) { /* penuh */ }
    }

    // Akun admin (panel) — demo
    var KUNCI_ADM = 'dt_demo_admin_akun_v1';
    function adminBawaan() {
        return [
            { username: 'superadmin', password: 'admin123', role: 'Super Admin' },
            { username: 'admin-demo', password: 'demo123', role: 'Admin' },
            { username: 'cs-demo', password: 'demo123', role: 'Layanan Pelanggan' }
        ];
    }
    function bacaAdmin() {
        try {
            var a = JSON.parse(localStorage.getItem(KUNCI_ADM));
            return (Array.isArray(a) && a.length) ? a : adminBawaan();
        } catch (e) { return adminBawaan(); }
    }
    function tulisAdmin(a) { try { localStorage.setItem(KUNCI_ADM, JSON.stringify(a)); } catch (e) {} }

    var TIER_BONUS = { 'Panelis Pemula': 10, 'Panelis Aktif': 15, 'Panelis Andal': 20, 'Panelis Senior': 25, 'Panelis Elite': 35 };
    var TIER_SOAL = { 'Panelis Pemula': 17, 'Panelis Aktif': 24, 'Panelis Andal': 18, 'Panelis Senior': 25, 'Panelis Elite': 25 };

    function waktu() { return new Date().toLocaleString('id-ID'); }
    function jstr(v) { return String(v === undefined || v === null ? '' : v).trim(); }
    function jint(v) { var n = parseInt(v, 10); return isNaN(n) ? 0 : n; }

    // ===== Implementasi tiap endpoint (sama perilakunya dengan server.js) =====
    var ENDPOINT = {
        'GET /api/publik': function (p, d) {
            return json({ urutan: d.urutan || {}, tier_aktif: d.tier_aktif || {}, urutan_tingkatan: d.urutan_tingkatan || {} });
        },
        'GET /api/data': function (p, d) { return json(d); },
        'GET /api/konten': function (p, d) {
            var k = d.konten || (d.konten = {});
            return json({ syarat: k.syarat || '', tanggal: k.tanggal || '', privasi: k.privasi || '', tanggalPrivasi: k.tanggalPrivasi || '', poin: k.poin || '', tanggalPoin: k.tanggalPoin || '' });
        },
        'GET /api/admin-akun': function (p, d) {
            return json({ akun: bacaAdmin().map(function (a) { return { username: a.username, role: a.role }; }) });
        },
        'POST /api/saldo-saya': function (p, d) {
            return json({ ok: true, saldo: jint(d.saldo[jstr(p.username)]) });
        },
        'POST /api/bank-simpan': function (p, d) {
            var u = jstr(p.username);
            if (!u || !jstr(p.bank) || !jstr(p.norek) || !jstr(p.nama)) return json({ ok: false, pesan: 'Lengkapi semua data bank' }, 400);
            if (!d.bank) d.bank = {};
            d.bank[u.toLowerCase()] = { bank: jstr(p.bank), norek: jstr(p.norek), nama: jstr(p.nama), waktu: new Date().toISOString() };
            return json({ ok: true, bank: d.bank[u.toLowerCase()] });
        },
        'POST /api/tarik-ajukan': function (p, d) {
            var u = jstr(p.username), jumlah = jint(p.jumlah);
            if (!u || !jumlah) return json({ ok: false, pesan: 'Data tidak lengkap' }, 400);
            if (jumlah < 10) return json({ ok: false, pesan: 'Penarikan minimal 10 poin' });
            if (jint(d.saldo[u]) < jumlah) return json({ ok: false, pesan: 'Saldo poin tidak cukup', saldo: jint(d.saldo[u]) });
            if (!d.bank || !d.bank[u.toLowerCase()]) return json({ ok: false, pesan: 'Ikat akun bank dulu sebelum mengajukan penarikan' });
            if (!d.tarik) d.tarik = {};
            if (!Array.isArray(d.tarik[u])) d.tarik[u] = [];
            var bk = d.bank[u.toLowerCase()];
            var idT = 'TRK-' + Date.now().toString(36).toUpperCase();
            d.tarik[u].unshift({ id: idT, jumlah: jumlah, status: 'menunggu', waktu: waktu(), bank: bk.bank, norek: bk.norek, nama: bk.nama });
            d.saldo[u] = jint(d.saldo[u]) - jumlah;
            if (!d.riwayatPoin) d.riwayatPoin = [];
            d.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: 'Penarikan poin (ditahan)', jumlah: '-' + jumlah, saldo: d.saldo[u], ket: idT + ' → ' + bk.bank });
            return json({ ok: true, id: idT, saldo: d.saldo[u] });
        },
        'POST /api/tarik-saya': function (p, d) {
            var u = jstr(p.username).toLowerCase();
            return json({ ok: true, bank: (d.bank && d.bank[u]) || null, daftar: (d.tarik && d.tarik[u]) ? d.tarik[u].slice(0, 20) : [] });
        },
        'POST /api/tarik-terima': function (p, d) {
            var u = jstr(p.username), idA = jstr(p.id);
            var arr = (d.tarik && d.tarik[u]) || [];
            var r = arr.filter(function(x) { return x.id === idA; })[0];
            if (!r) return json({ ok: false, pesan: 'Permintaan tidak ditemukan' }, 404);
            if (r.status !== 'menunggu') return json({ ok: false, pesan: 'Permintaan sudah diproses' });
            r.status = 'diterima'; r.waktuProses = waktu();
            return json({ ok: true });
        },
        'POST /api/tarik-tolak': function (p, d) {
            var u = jstr(p.username), idA = jstr(p.id);
            var arr = (d.tarik && d.tarik[u]) || [];
            var r = arr.filter(function(x) { return x.id === idA; })[0];
            if (!r) return json({ ok: false, pesan: 'Permintaan tidak ditemukan' }, 404);
            if (r.status !== 'menunggu') return json({ ok: false, pesan: 'Permintaan sudah diproses' });
            r.status = 'ditolak'; r.waktuProses = waktu();
            d.saldo[u] = jint(d.saldo[u]) + r.jumlah;
            if (!d.riwayatPoin) d.riwayatPoin = [];
            d.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: 'Penarikan ditolak (dikembalikan)', jumlah: '+' + r.jumlah, saldo: d.saldo[u], ket: idA + ' oleh admin' });
            return json({ ok: true, saldo: d.saldo[u] });
        },
        'POST /api/riwayat-poin': function (p, d) {
            var u = jstr(p.username);
            var daftar = (d.riwayatPoin || []).filter(function(r) { return r.username === u; }).slice(0, 60);
            return json({ ok: true, daftar: daftar });
        },
        'GET /api/captcha-baru': function () {
            return json({ ok: true, id: 'demo', svg: '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="70"><rect width="220" height="70" fill="#f4f6ff" rx="10"/><text x="34" y="50" font-size="34" font-weight="700" fill="#ff8b23">DEMO</text></svg>' });
        },
        'POST /api/captcha-cek': function (p, d) {
            var tiket = 'tiket-demo-' + Date.now();
            if (!d.captcha) d.captcha = {};
            d.captcha[tiket] = { lulus: 1, dibuat: Date.now() };
            return json({ ok: true, tiket: tiket });
        },
        'GET /api/gateway-lihat': function () {
            return json({ smtp: { host: '', port: '', user: '', dari: '', passAda: false }, fonnte: { tokenAda: false }, demo: true });
        },
        'GET /api/log-lihat': function (p, d) { return json({ ok: true, logs: d.log_aktivitas || [] }); },

        'POST /api/admin-login': function (p) {
            var u = jstr(p.username).toLowerCase();
            var a = bacaAdmin().filter(function (x) { return x.username.toLowerCase() === u; })[0];
            if (!a || String(p.password || '') !== a.password) return json({ ok: false, pesan: 'Nama pengguna atau kata sandi salah' });
            return json({ ok: true, akun: { username: a.username, role: a.role } });
        },
        'POST /api/admin-akun-simpan': function (p) {
            var adm = bacaAdmin();
            var lama = jstr(p.akunLama), baru = p.akun || {};
            var u = jstr(baru.username);
            if (!u || !baru.role) return json({ ok: false, pesan: 'Data tidak lengkap' }, 400);
            var idx = -1, dup = -1;
            adm.forEach(function (x, i) {
                if (x.username.toLowerCase() === lama.toLowerCase()) idx = i;
                if (x.username.toLowerCase() === u.toLowerCase()) dup = i;
            });
            if (dup >= 0 && dup !== idx) return json({ ok: false, pesan: 'Nama pengguna sudah dipakai' }, 409);
            var entri = { username: u, password: jstr(baru.password) || (idx >= 0 ? adm[idx].password : ''), role: String(baru.role) };
            if (idx >= 0) adm[idx] = entri; else adm.push(entri);
            tulisAdmin(adm);
            return json({ ok: true });
        },
        'POST /api/admin-akun-hapus': function (p) {
            var u = jstr(p.username).toLowerCase();
            tulisAdmin(bacaAdmin().filter(function (x) { return x.username.toLowerCase() !== u; }));
            return json({ ok: true });
        },
        'POST /api/login': function (p, d) {
            var u = jstr(p.username).toLowerCase();
            var a = d.akun.filter(function (x) { return x.username.toLowerCase() === u; })[0];
            if (!a || String(p.password || '') !== (a.password || '')) return json({ ok: false, pesan: 'Nama pengguna atau kata sandi salah' });
            return json({ ok: true, akun: { username: a.username, nama: a.nama || a.username, demo: !!a.demo } });
        },
        'POST /api/akun-daftar': function (p, d) {
            var u = jstr(p.username);
            if (!u || !p.password) return json({ ok: false, pesan: 'Data tidak lengkap' }, 400);
            var idx = -1;
            d.akun.forEach(function (a, i) { if (a.username.toLowerCase() === u.toLowerCase()) idx = i; });
            var diNisan = (d.dihapus || []).some(function (x) { return x.toLowerCase() === u.toLowerCase(); });
            if (idx >= 0 && !diNisan) return json({ ok: false, pesan: 'Nama pengguna sudah dipakai' }, 409);
            var entri = { username: u, password: String(p.password || ''), nama: jstr(p.nama) || u,
                dibuat: idx >= 0 ? d.akun[idx].dibuat : new Date().toISOString() };
            if (idx >= 0) d.akun[idx] = entri; else d.akun.push(entri);
            d.dihapus = (d.dihapus || []).filter(function (x) { return x.toLowerCase() !== u.toLowerCase(); });
            return json({ ok: true, daftarUlang: idx >= 0 });
        },
        'POST /api/akun-hapus': function (p, d) {
            var u = jstr(p.username);
            d.akun = d.akun.filter(function (a) { return a.username.toLowerCase() !== u.toLowerCase(); });
            delete d.urutan[u]; delete d.saldo[u]; delete d.riwayat[u]; delete d.misi[u];
            if (!d.dihapus) d.dihapus = [];
            if (!d.dihapus.some(function (x) { return x.toLowerCase() === u.toLowerCase(); })) d.dihapus.push(u);
            return json({ ok: true });
        },

        // ===== Pendaftaran OTP (mode demo: kode tampil di layar) =====
        'POST /api/daftar-mulai': function (p, d) {
            var u = jstr(p.username), nama = jstr(p.nama), sandi = String(p.password || '');
            var email = jstr(p.email).toLowerCase();
            var hp = jstr(p.hp).replace(/[^0-9+]/g, '');
            if (hp.charAt(0) === '+') hp = hp.slice(1);
            if (hp.charAt(0) === '0') hp = '62' + hp.slice(1);
            if (nama.length < 2) return json({ ok: false, pesan: 'Isi nama lengkap Anda' }, 400);
            if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(u)) return json({ ok: false, pesan: 'Nama pengguna: 3-20 karakter (huruf/angka/titik/garis/underscore)' }, 400);
            if (sandi.length < 6) return json({ ok: false, pesan: 'Kata sandi minimal 6 karakter' }, 400);
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, pesan: 'Alamat email tidak valid' }, 400);
            if (!/^[0-9]{9,16}$/.test(hp)) return json({ ok: false, pesan: 'Nomor HP tidak valid (contoh: 081234567890)' }, 400);
            var sudah = d.akun.some(function (a) { return a.username.toLowerCase() === u.toLowerCase(); });
            if (sudah) return json({ ok: false, pesan: 'Nama pengguna sudah dipakai' }, 409);
            d.daftarPending[u.toLowerCase()] = {
                username: u, nama: nama, password: sandi, email: email, hp: hp,
                otpEmail: String(Math.floor(100000 + Math.random() * 900000)),
                otpHp: String(Math.floor(100000 + Math.random() * 900000)),
                kedaluwarsa: Date.now() + 5 * 60 * 1000, terakhirKirim: Date.now(), percobaan: 0
            };
            var r = d.daftarPending[u.toLowerCase()];
            return json({ ok: true, demoEmail: true, demoHp: true, otpEmailDemo: r.otpEmail, otpHpDemo: r.otpHp });
        },
        'POST /api/daftar-kirim-ulang': function (p, d) {
            var r = d.daftarPending[jstr(p.username).toLowerCase()];
            if (!r) return json({ ok: false, pesan: 'Pendaftaran tidak ditemukan — ulangi dari awal' }, 404);
            var tunggu = 55000 - (Date.now() - r.terakhirKirim);
            if (tunggu > 0) return json({ ok: false, pesan: 'Tunggu ' + Math.ceil(tunggu / 1000) + ' detik lagi' }, 429);
            r.otpEmail = String(Math.floor(100000 + Math.random() * 900000));
            r.otpHp = String(Math.floor(100000 + Math.random() * 900000));
            r.kedaluwarsa = Date.now() + 5 * 60 * 1000;
            r.terakhirKirim = Date.now();
            return json({ ok: true, demoEmail: true, demoHp: true, otpEmailDemo: r.otpEmail, otpHpDemo: r.otpHp });
        },
        'POST /api/daftar-verifikasi': function (p, d) {
            var r = d.daftarPending[jstr(p.username).toLowerCase()];
            if (!r) return json({ ok: false, pesan: 'Pendaftaran tidak ditemukan — ulangi dari awal' }, 404);
            if (Date.now() > r.kedaluwarsa) { delete d.daftarPending[r.username.toLowerCase()]; return json({ ok: false, pesan: 'OTP kedaluwarsa — ulangi pendaftaran' }, 410); }
            var salahE = jstr(p.otpEmail) !== r.otpEmail, salahH = jstr(p.otpHp) !== r.otpHp;
            if (salahE || salahH) {
                r.percobaan = (r.percobaan || 0) + 1;
                if (r.percobaan >= 5) { delete d.daftarPending[r.username.toLowerCase()]; return json({ ok: false, pesan: 'Terlalu banyak percobaan salah — ulangi pendaftaran dari awal' }, 429); }
                var mana = salahE && salahH ? 'Email & HP' : (salahE ? 'Email' : 'HP');
                return json({ ok: false, pesan: 'Kode OTP ' + mana + ' salah (sisa ' + (5 - r.percobaan) + ' percobaan)' }, 400);
            }
            d.dihapus = (d.dihapus || []).filter(function (x) { return x.toLowerCase() !== r.username.toLowerCase(); });
            var idx = -1;
            d.akun.forEach(function (a, i) { if (a.username.toLowerCase() === r.username.toLowerCase()) idx = i; });
            var akunBaru = { username: r.username, password: r.password, nama: r.nama, email: r.email, hp: r.hp,
                emailTerverifikasi: true, hpTerverifikasi: true, demo: false, dibuat: new Date().toISOString() };
            if (idx >= 0) d.akun[idx] = akunBaru; else d.akun.push(akunBaru);
            delete d.daftarPending[r.username.toLowerCase()];
            return json({ ok: true, akun: { username: akunBaru.username, nama: akunBaru.nama } });
        },

        // ===== Saldo & kode top-up =====
        'POST /api/saldo-panelis': function (p, d) {
            var u = jstr(p.username);
            var biaya = Math.max(1, Math.min(999999, jint(p.biaya)));
            if (!u || !biaya) return json({ ok: false, pesan: 'Data tidak lengkap' }, 400);
            var sekarang = jint(d.saldo[u]);
            if (sekarang < biaya) return json({ ok: false, pesan: 'Saldo poin tidak cukup', butuh: biaya, saldo: sekarang });
            var tierS = (d.misi[u] && d.misi[u].tier) || 'Panelis Pemula';
            d.saldo[u] = sekarang - biaya;
            if (!d.potongan) d.potongan = {};
            if (!d.potongan[u]) d.potongan[u] = {};
            d.potongan[u][tierS] = (parseInt(d.potongan[u][tierS], 10) || 0) + biaya;
            if (!d.riwayatPoin) d.riwayatPoin = [];
            d.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: 'Potong survey', jumlah: '-' + biaya, saldo: d.saldo[u], ket: 'Tingkatan ' + tierS });
            return json({ ok: true, potong: biaya, saldo: d.saldo[u], tier: tierS });
        },
        'POST /api/saldo-ubah': function (p, d) {
            var u = jstr(p.username), delta = jint(p.delta);
            if (!u || !delta) return json({ ok: false, pesan: 'Data tidak lengkap' }, 400);
            var sekarang = jint(d.saldo[u]);
            d.saldo[u] = Math.max(0, sekarang + delta);
            if (!d.riwayatPoin) d.riwayatPoin = [];
            d.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: delta > 0 ? 'Tambah oleh admin' : 'Kurangi oleh admin', jumlah: (delta > 0 ? '+' : '−') + Math.abs(d.saldo[u] - sekarang), saldo: d.saldo[u], ket: 'Panel admin' });
            return json({ ok: true, saldo: d.saldo[u], sebelum: sekarang, berubah: Math.abs(d.saldo[u] - sekarang) });
        },
        'POST /api/saldo-set': function (p, d) {
            var u = jstr(p.username);
            if (!u) return json({ ok: false }, 400);
            d.saldo[u] = Math.max(0, jint(p.nilai));
            return json({ ok: true });
        },
        'POST /api/kode-buat': function (p, d) {
            var kode = jstr(p.kode);
            if (!kode) return json({ ok: false, pesan: 'Kode tidak boleh kosong' }, 400);
            if (d.kode[kode]) return json({ ok: false, pesan: 'Kode sudah terdaftar' }, 409);
            d.kode[kode] = { amount: jint(p.amount), user: jstr(p.user), tipe: p.tipe || 'tambah',
                status: 'aktif', dibuat: new Date().toISOString() };
            return json({ ok: true });
        },
        'POST /api/kode-pakai': function (p, d) {
            var kode = jstr(p.kode), oleh = jstr(p.username || p.oleh);
            if (!kode || !oleh) return json({ ok: false, pesan: 'Data tidak lengkap' }, 400);
            var reg = d.kode[kode];
            if (reg) {
                if (reg.status === 'dipakai') return json({ ok: false, pesan: 'Kode sudah pernah dipakai — hanya berlaku 1 kali!', sudah: true });
                var amt = jint(reg.amount), tipe = reg.tipe || 'tambah';
                var sekarang = jint(d.saldo[oleh]);
                if (tipe === 'kurangi' && sekarang < amt) return json({ ok: false, pesan: 'Saldo penerima tidak cukup untuk dipotong ' + amt + ' poin' });
                if (p.konfirmasi) {
                    d.saldo[oleh] = (tipe === 'kurangi') ? (sekarang - amt) : (sekarang + amt);
                    reg.status = 'dipakai'; reg.dipakaiOleh = oleh; reg.dipakaiWaktu = new Date().toISOString();
                    d.kodeTerpakai[kode] = { oleh: oleh, waktu: reg.dipakaiWaktu };
                }
                return json({ ok: true, tipe: tipe, amount: amt, saldo: jint(d.saldo[oleh]), konfirmasi: p.konfirmasi === true });
            }
            if (d.kodeTerpakai[kode]) return json({ ok: false, pesan: 'Kode sudah pernah dipakai — hanya berlaku 1 kali!', sudah: true });
            var amtL = 0;
            var mL = /^DT-([0-9A-Z]{4})-/.exec(kode);
            if (mL) amtL = parseInt(mL[1], 36) || 0;
            if (p.konfirmasi) {
                d.kodeTerpakai[kode] = { oleh: oleh, waktu: new Date().toISOString() };
                d.saldo[oleh] = jint(d.saldo[oleh]) + amtL;
            }
            return json({ ok: true, tipe: 'tambah', amount: amtL, saldo: jint(d.saldo[oleh]), konfirmasi: p.konfirmasi === true });
        },

        // ===== Penugasan, tingkatan, riwayat, misi =====
        'POST /api/user-urutan': function (p, d) {
            var u = jstr(p.username);
            if (!u) return json({ ok: false }, 400);
            if (p.hapus) delete d.urutan[u]; else d.urutan[u] = p.asg || {};
            return json({ ok: true });
        },
        'POST /api/user-sandi': function (p, d) {
            var u = jstr(p.username), baru = String(p.sandiBaru || '');
            if (!u || baru.length < 6) return json({ ok: false, pesan: 'Kata sandi minimal 6 karakter' }, 400);
            var a = d.akun.filter(function (x) { return x.username.toLowerCase() === u.toLowerCase(); })[0];
            if (!a) return json({ ok: false, pesan: 'User tidak ada' }, 404);
            a.password = baru; delete a.passwordHash;
            return json({ ok: true });
        },
        'POST /api/tier-aktif': function (p, d) {
            var t = jstr(p.tier);
            if (!t) return json({ ok: false }, 400);
            if (!d.tier_aktif) d.tier_aktif = {};
            if (p.nonaktif) delete d.tier_aktif[t]; else d.tier_aktif[t] = true;
            return json({ ok: true });
        },
        'POST /api/urutan-tingkatan': function (p, d) {
            var t = jstr(p.tier);
            if (!t || !Array.isArray(p.seq)) return json({ ok: false }, 400);
            if (!d.urutan_tingkatan) d.urutan_tingkatan = {};
            d.urutan_tingkatan[t] = p.seq;
            return json({ ok: true });
        },
        'POST /api/riwayat-tambah': function (p, d) {
            var u = jstr(p.username), e = p.entri || {};
            if (!u) return json({ ok: false }, 400);
            if (!d.riwayat[u]) d.riwayat[u] = [];
            d.riwayat[u].unshift({ label: jstr(e.label), ok: e.ok !== false, tier: jstr(e.tier), waktu: jstr(e.waktu) || waktu(), tanggal: jstr(e.tanggal) });
            d.riwayat[u] = d.riwayat[u].slice(0, 200);
            return json({ ok: true });
        },
        'POST /api/riwayat-hapus': function (p, d) {
            var u = jstr(p.username);
            if (!u) return json({ ok: false }, 400);
            delete d.riwayat[u];
            return json({ ok: true });
        },
        'POST /api/riwayat-tukar-bersih': function (p, d) {
            d.kodeTerpakai = {};
            return json({ ok: true });
        },
        'POST /api/misi-set': function (p, d) {
            var u = jstr(p.username);
            if (!u) return json({ ok: false }, 400);
            if (!p.misi) { delete d.misi[u]; return json({ ok: true }); }
            var soal = TIER_SOAL[p.misi.tier];
            if (!soal) return json({ ok: false, pesan: 'Tingkatan tidak dikenal' }, 400);
            d.misi[u] = { tier: String(p.misi.tier), emoji: jstr(p.misi.emoji).slice(0, 8),
                step: Math.max(0, Math.min(jint(p.misi.step), soal - 1)),
                wins: Math.max(0, Math.min(jint(p.misi.wins), soal)) };
            return json({ ok: true });
        },

        // ===== Konten halaman & gateway =====
        'POST /api/konten-simpan': function (p, d) {
            if (!d.konten) d.konten = {};
            var tgl = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
            if (typeof p.syarat === 'string') { d.konten.syarat = p.syarat; d.konten.tanggal = jstr(p.tanggal) || tgl; }
            if (typeof p.privasi === 'string') { d.konten.privasi = p.privasi; d.konten.tanggalPrivasi = jstr(p.tanggalPrivasi) || tgl; }
            if (typeof p.poin === 'string') { d.konten.poin = p.poin; d.konten.tanggalPoin = jstr(p.tanggalPoin) || tgl; }
            return json({ ok: true });
        },
        'POST /api/gateway-simpan': function () { return json({ ok: true, demo: true }); },

        // ===== Log per akun admin =====
        'POST /api/tier-selesai': function (p, d) {
            var u = jstr(p.username), tier = jstr(p.tier);
            if (!u || !TIER_SOAL[tier]) return json({ ok: false, pesan: 'Data tidak lengkap / tingkatan tidak dikenal' }, 400);
            var dipakai = parseInt((d.potongan[u] && d.potongan[u][tier]) || 0, 10);
            var bonus = TIER_BONUS[tier] !== undefined ? TIER_BONUS[tier] : 10;
            var keuntungan = Math.round(dipakai * bonus / 100);
            var dibayar = dipakai + keuntungan;
            d.saldo[u] = jint(d.saldo[u]) + dibayar;
            if (d.potongan[u]) delete d.potongan[u][tier];
            if (d.misi) delete d.misi[u];
            if (!d.riwayatPoin) d.riwayatPoin = [];
            d.riwayatPoin.unshift({ username: u, waktu: waktu(), jenis: 'Pembayaran tingkatan', jumlah: '+' + dibayar, saldo: d.saldo[u], ket: tier });
            return json({ ok: true, selesai: true, tier: tier, dipakai: dipakai, keuntungan: keuntungan, dibayar: dibayar, bonus: bonus, saldo: d.saldo[u] });
        },
        'POST /api/log-tambah': function (p, d) {
            var actor = jstr(p.actor) || 'sistem', action = jstr(p.action);
            if (!action) return json({ ok: false }, 400);
            d.log_aktivitas.unshift({ waktu: waktu(), actor: actor, action: action });
            d.log_aktivitas = d.log_aktivitas.slice(0, 1000);
            return json({ ok: true });
        },
        'POST /api/log-hapus': function (p, d) { d.log_aktivitas = []; return json({ ok: true }); }
    };

    function json(obj, status) { return { status: status || 200, body: JSON.stringify(obj) }; }

    // ===== Alikan window.fetch untuk URL /api/... =====
    // Urutan: 1) server sungguhan (server-demo.js) bila ada → data tersinkron
    //         antar perangkat. 2) bila tidak ada server (GitHub Pages murni),
    //         pakai simulasi localStorage di bawah.
    var fetchAsli = window.fetch ? window.fetch.bind(window) : null;

    function jawabanSimulasi(opts, path) {
        var kunci = (opts.method || 'GET').toUpperCase() + ' ' + path;
        var fn = ENDPOINT[kunci];
        if (!fn) {
            return { status: 404, body: '{"ok":false,"pesan":"API tidak dikenal (demo)"}' };
        }
        var body = {};
        try { body = JSON.parse(opts.body || '{}'); } catch (e) { body = {}; }
        var d = baca();
        var hasil = fn(body, d);
        tulis(d);
        return hasil;
    }

    function bungkus(hasil) {
        var status = hasil.status, teks = hasil.body;
        return {
            status: status, ok: status >= 200 && status < 300,
            json: function () { return Promise.resolve(JSON.parse(teks)); },
            text: function () { return Promise.resolve(teks); }
        };
    }

    window.fetch = function (url, opts) {
        opts = opts || {};
        var u = String(url || '');
        var m = /^https?:\/\/[^/]+(\/api\/[a-z-]*)/.exec(u);
        var path = m ? m[1] : (u.indexOf('/api/') === 0 ? u.split('?')[0] : null);
        if (!path || !fetchAsli) return fetchAsli ? fetchAsli(url, opts) : Promise.reject(new Error('fetch tidak tersedia'));

        // 1) Coba server sungguhan dulu
        return fetchAsli(url, opts).then(function (r) {
            if (r.status === 404) throw new Error('tanpa-api');   // server tak kenal API → shim
            return r;
        }).catch(function () {
            // 2) Tidak ada server / API tak dikenal → simulasi lokal
            return bungkus(jawabanSimulasi(opts, path));
        });
    };

    // Info kecil di console agar jelas ini versi demo
    try { console.info('%cDigital Turbine.ink — MODE DEMO (data tersimpan di browser ini)', 'color:#ff8b23;font-weight:bold'); } catch (e) {}
})();
