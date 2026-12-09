function mulaiSurvey() {
    // ===== Bangun daftar gambar dari config =====
    // Ikutkan setelan admin yang tersimpan otomatis di browser (dt_stock_overrides)
    let daftarGambar = (typeof GAME_IMAGES !== 'undefined' ? GAME_IMAGES : []);
    try {
        const ov = JSON.parse(localStorage.getItem('dt_stock_overrides') || '{}');
        daftarGambar = daftarGambar.map(function(item) {
            return ov[item.file] ? Object.assign({}, item, ov[item.file]) : item;
        });
    } catch (e) { /* abaikan */ }
    const activeImages = daftarGambar.filter(item => item.enabled);

    // Peringatan: config gambar gagal dimuat
    if (typeof GAME_IMAGES === 'undefined') {
        const banner = document.createElement('div');
        banner.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2000;' +
            'background:#dc3545;color:#fff;padding:12px 20px;border-radius:12px;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.3);';
        banner.appendChild(document.createTextNode('⚠️ Daftar gambar gagal dimuat. '));
        const btn = document.createElement('button');
        btn.textContent = '🔄 Muat Ulang';
        btn.style.cssText = 'background:#fff;color:#dc3545;border:none;padding:5px 12px;border-radius:12px;font-weight:700;cursor:pointer;margin-left:8px;';
        btn.addEventListener('click', function() { location.reload(); });
        banner.appendChild(btn);
        document.body.appendChild(banner);
    }

    // ===== Login Pemain (demo) =====
    function namaPemain() {
        try {
            return (JSON.parse(localStorage.getItem('dt_pemain') || 'null') || {}).nama || null;
        } catch (e) {
            return null;
        }
    }

    (function initPemain() {
        // Lewati jika versi inline di index.html sudah memasang logika login
        if (typeof window !== 'undefined' && window.__pemainSiap) return;

        // Semai akun demo pemain sekali
        try {
            if (!localStorage.getItem('dt_pemain_akun')) {
                localStorage.setItem('dt_pemain_akun', JSON.stringify([
                    { username: 'pemain-demo', password: 'demo123', nama: 'Pemain Demo', demo: true }
                ]));
            }
        } catch (e) { /* abaikan */ }

        const overlay = document.getElementById('pemain-login');
        const bar = document.getElementById('pemain-bar');
        if (!overlay || !bar) return;

        function tampilkanPemain() {
            const nama = namaPemain();
            if (nama) {
                overlay.classList.add('hidden');
                bar.classList.remove('hidden');
                document.getElementById('pemain-nama').textContent = nama;
            } else {
                overlay.classList.remove('hidden');
                bar.classList.add('hidden');
            }
        }

        document.getElementById('pemain-form').addEventListener('submit', function(e) {
            e.preventDefault();
            const u = document.getElementById('pemain-user').value.trim();
            const p = document.getElementById('pemain-pass').value;
            const err = document.getElementById('pemain-error');
            let akun = null;
            try {
                const uu = u.toLowerCase();
                akun = (JSON.parse(localStorage.getItem('dt_pemain_akun') || '[]'))
                    .find(a => String(a.username).toLowerCase() === uu && a.password === p) || null;
            } catch (e2) { akun = null; }
            if (!akun) {
                err.textContent = 'Nama pengguna atau kata sandi salah!';
                err.classList.remove('hidden');
                return;
            }
            err.classList.add('hidden');
            try { localStorage.setItem('dt_pemain', JSON.stringify({ nama: akun.nama || u })); } catch (e3) {}
            tampilkanPemain();
        });

        document.getElementById('pemain-tamu').addEventListener('click', function() {
            try { localStorage.setItem('dt_pemain', JSON.stringify({ nama: 'Tamu' })); } catch (e2) {}
            tampilkanPemain();
        });

        document.getElementById('pemain-keluar').addEventListener('click', function() {
            try { localStorage.removeItem('dt_pemain'); } catch (e2) {}
            tampilkanPemain();
        });

        tampilkanPemain();
    })();

    // ===== Pengaturan dari panel admin (menu Pengaturan) =====
    (function terapkanPengaturan() {
        let st = {};
        try {
            st = JSON.parse(localStorage.getItem('dt_game_settings') || '{}');
        } catch (e) { st = {}; }

        // Pesan sambutan di layar pilih gelar
        const sambutan = document.getElementById('game-sambutan');
        if (sambutan) {
            if (st.sambutan) {
                sambutan.textContent = st.sambutan;
                sambutan.classList.remove('hidden');
            }
        }

        // Kontak promosi
        if (st.wa) {
            const wa = document.getElementById('promo-wa');
            if (wa) wa.href = 'https://wa.me/' + String(st.wa).replace(/[^0-9]/g, '');
        }
        if (st.email) {
            const mail = document.getElementById('promo-mail');
            if (mail) mail.href = 'mailto:' + st.email;
        }
    })();

    // ===== Kunci data per-user: data demo & tiap user terpisah penuh =====
    function kUser(base) {
        var u = userAktif() || 'tamu';
        return 'dt_u_' + String(u).toLowerCase().replace(/[^a-z0-9_-]/g, '') + '__' + base;
    }

    // ===== Saldo Poin (dikelola MANUAL via kode top-up dari admin) =====
    // Survey tidak menambah/mengurangi saldo otomatis — hanya tampilkan.
    const rawPoints = localStorage.getItem(kUser('points'));
    let points = rawPoints === null ? 0 : parseInt(rawPoints, 10) || 0;
    let streak = parseInt(localStorage.getItem(kUser('streak')) || '0', 10);

    const pointsEl = document.getElementById('points');
    const streakEl = document.getElementById('streak');

    function updatePointsDisplay() {
        pointsEl.textContent = points;
        streakEl.textContent = streak;
        updateSubmitButton();
    }

    function savePoints() {
        // Saldo otentik ada di SERVER — ditarik via periksaAksesDariServer()
        // dan diperbarui server lewat /api/saldo-panelis. Lokal hanya cermin.
        localStorage.setItem(kUser('points'), points);
        localStorage.setItem(kUser('streak'), streak);
    }

    // ===== Nilai poin gambar dinamis (Total Poin dari panel admin) =====
    // Jika admin mengisi "Total poin gambar" untuk tingkatan ini, setiap
    // gambar yang muncul menampilkan nilai ≈ total ÷ jumlah penyelesaian
    // (dibulatkan rapi, bervariasi dekat angka itu). Tanpa itu, nilai asli.
    function fmtAngka(n) {
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    // ===== Survey khusus per user (dari panel admin → Kelola Survey → 👤 Per User) =====
    function userAktif() {
        try {
            const p = JSON.parse(localStorage.getItem('dt_pemain') || 'null') || {};
            if (p.username) return p.username;
            if (p.nama) {
                const akun = JSON.parse(localStorage.getItem('dt_pemain_akun') || '[]');
                for (var i = 0; i < akun.length; i++) {
                    if (akun[i].nama === p.nama) return akun[i].username;
                }
                return p.nama;
            }
            return null;
        } catch (e) { return null; }
    }

    function assignUser() {
        const u = userAktif();
        if (!u) return null;
        try {
            const data = JSON.parse(localStorage.getItem('dt_user_urutan') || '{}');
            return (data && data[u]) || null;
        } catch (e) { return null; }
    }

    function totalPoinTier() {
        // Prioritas: total poin khusus user → total poin tingkatan → 0
        const a = assignUser();
        if (a && parseInt(a.total, 10) > 0) return parseInt(a.total, 10);
        if (!selectedTier) return 0;
        try {
            const data = JSON.parse(localStorage.getItem('dt_panelis_poin') || '{}');
            return parseInt(data[selectedTier.name], 10) || 0;
        } catch (e) { return 0; }
    }

    function nilaiPerGambar(posisi) {
        const total = totalPoinTier();
        const dasar = total / Math.max(1, selectedTier.soal);
        const faktor = [1.15, 0.9, 1.05, 0.95, 1.1, 1.0];
        let v = dasar * faktor[posisi % faktor.length];
        if (v >= 1000) v = Math.round(v / 100) * 100;
        else if (v >= 100) v = Math.round(v / 10) * 10;
        else if (v >= 20) v = Math.round(v / 5) * 5;
        else v = Math.max(1, Math.round(v));
        return Math.max(1, Math.round(v));
    }

    function poinTampil(item) {
        // Nilai yang tampil = nilai asli gambar (badge dinamis ikut nilai ini).
        // Pemilihan gambar mendekati target total dilakukan di nextImage().
        return (item && item.points) || 0;
    }

    // Badge poin dinamis (lapisan di atas badge bawaan gambar)
    function perbaruiBadge(nilai) {
        const ov = document.getElementById('badge-overlay');
        if (!ov) return;
        const el = document.getElementById('badge-nilai');
        if (el) el.textContent = fmtAngka(nilai);
        ov.classList.remove('hidden');
        aturUkuranBadge();
        // Gambar dari cache kadang tidak memicu event load —
        // pastikan ukuran badge terpasang dengan beberapa percobaan.
        setTimeout(aturUkuranBadge, 80);
        setTimeout(aturUkuranBadge, 350);
        if (typeof requestAnimationFrame !== 'undefined') {
            requestAnimationFrame(aturUkuranBadge);
            requestAnimationFrame(function() { setTimeout(aturUkuranBadge, 60); });
        }
    }

    function aturUkuranBadge() {
        const ov = document.getElementById('badge-overlay');
        if (!ov || !currentImg) return;
        const w = currentImg.clientWidth ||
                  (currentImg.parentElement ? currentImg.parentElement.clientWidth : 0) || 0;
        if (w > 0) ov.style.fontSize = (w * 0.062) + 'px';
    }
    if (typeof window !== 'undefined') window.addEventListener('resize', aturUkuranBadge);

    // ===== Bantu terjemahan (kamus di bahasa.js; cadangan = Indonesia) =====
    function T(kunci, cadangan) {
        try { if (typeof dtT === "function") return dtT(kunci, cadangan); } catch (e) {}
        return cadangan;
    }
    function TF(kunci, cadangan, peta) {
        var s = T(kunci, cadangan);
        try { if (typeof dtFmt === "function") return dtFmt(s, peta); } catch (e) {}
        var hasil = s;
        for (var k in peta) hasil = hasil.split("{" + k + "}").join(peta[k]);
        return hasil;
    }

    // ===== Riwayat Pengerjaan (live) — menggantikan "Rekor" =====
    const riwayatListEl = document.getElementById('riwayat-list');
    const tierNowEl = document.getElementById('tier-now');

    function muatRiwayat() {
        try { return JSON.parse(localStorage.getItem(kUser('riwayat')) || '[]'); }
        catch (e) { return []; }
    }

    function renderRiwayat() {
        if (!riwayatListEl) return;
        const daftar = muatRiwayat();
        riwayatListEl.innerHTML = '';
        if (!daftar.length) {
            const li = document.createElement('li');
            li.className = 'riwayat-kosong';
            li.textContent = T('riwayat_kosong', 'Belum ada pengerjaan — mulai survey untuk mengisi riwayat.');
            riwayatListEl.appendChild(li);
            return;
        }
        daftar.slice(0, 30).forEach(function(r) {
            const li = document.createElement('li');
            li.className = 'riwayat-item ' + (r.ok ? 'ok' : 'gagal');
            const st = document.createElement('span');
            st.className = 'riwayat-status';
            st.textContent = r.ok ? '✅' : '❌';
            const nm = document.createElement('span');
            nm.className = 'riwayat-nama';
            nm.textContent = r.label;
            const tr = document.createElement('span');
            tr.className = 'riwayat-tier';
            tr.textContent = r.tier;
            const wk = document.createElement('span');
            wk.className = 'riwayat-waktu';
            wk.textContent = r.waktu;
            li.appendChild(st); li.appendChild(nm); li.appendChild(tr); li.appendChild(wk);
            riwayatListEl.appendChild(li);
        });
    }

    function tambahRiwayat(label, ok) {
        try {
            const daftar = muatRiwayat();
            const entriBaru = {
                label: label,
                ok: ok,
                tier: selectedTier ? (selectedTier.emoji + ' ' + selectedTier.name) : '—',
                waktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                tanggal: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
            };
            daftar.unshift(entriBaru);
            localStorage.setItem(kUser('riwayat'), JSON.stringify(daftar.slice(0, 200)));
            // Kirim ke server — hasil nyata user terlihat di panel admin
            if (typeof fetch === 'function') {
                try {
                    fetch('/api/riwayat-tambah', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                        body: JSON.stringify({ username: userAktif() || 'tamu', entri: entriBaru })
                    });
                } catch (e2) { /* offline */ }
            }
        } catch (e) { /* abaikan */ }
        renderRiwayat();
    }

    function perbaruiTierNow() {
        if (!tierNowEl) return;
        tierNowEl.textContent = selectedTier
            ? selectedTier.emoji + ' ' + selectedTier.name + ' (' +
              Math.min(missionStep + 1, selectedTier.soal) + '/' + selectedTier.soal + ')'
            : '—';
    }

    // Animasi poin melayang (tambah/potong)
    function animasiPoin(teks) {
        const floatEl = document.createElement('div');
        floatEl.className = 'float-points';
        floatEl.textContent = teks;
        const wadah = document.querySelector('.game-container');
        if (!wadah) return;
        wadah.appendChild(floatEl);
        setTimeout(() => floatEl.remove(), 1200);
    }

    function addPoints(amount) {
        points += amount;
        savePoints();
        updatePointsDisplay();
        animasiPoin('+' + fmtAngka(amount));
    }

    // ===== Navigasi Layar =====
    const views = {
        gelar: document.getElementById('view-gelar'),
        game: document.getElementById('view-game'),
        done: document.getElementById('view-done'),
    };

    function showView(name) {
        Object.keys(views).forEach(key => {
            views[key].classList.toggle('hidden', key !== name);
        });
    }

    // ===== Sistem Tingkatan Panelis (dipilih pemain) =====
    // Bonus = persentase tambahan poin; soal = jumlah penyelesaian; success = peluang berhasil (%)
    const TIERS = [
        { name: 'Panelis Pemula',   emoji: '🌱', bonus: 10, soal: 17, success: 70, bintang: 1 },
        { name: 'Panelis Aktif', emoji: '🧭', bonus: 15, soal: 24, success: 60, bintang: 2 },
        { name: 'Panelis Andal',  emoji: '⚔️', bonus: 20, soal: 18, success: 50, bintang: 3 },
        { name: 'Panelis Senior',       emoji: '🛡️', bonus: 25, soal: 25, success: 40, bintang: 4 },
        { name: 'Panelis Elite',    emoji: '👑', bonus: 35, soal: 25, success: 30, bintang: 5 },
    ];
    // Setelan gelar dari panel admin (menu Kelola Survey > sub menu gelar)
    try {
        const ovGelar = JSON.parse(localStorage.getItem('dt_gelar_overrides') || '{}');
        // Migrasi sekali: jumlah penyelesaian lama (42/52/62/72/82) -> baru (17/24/18/25/25).
        // Hanya menyentuh nilai yang masih persis nilai lama — ubahan manual admin dipertahankan.
        const migrasiSoal = {
            'Panelis Pemula': { lama: 42, baru: 17 },
            'Panelis Aktif': { lama: 52, baru: 24 },
            'Panelis Andal': { lama: 62, baru: 18 },
            'Panelis Senior': { lama: 72, baru: 25 },
            'Panelis Elite': { lama: 82, baru: 25 }
        };
        let adaPerubahan = false;
        TIERS.forEach(function(t) {
            const o = ovGelar[t.name];
            const m = migrasiSoal[t.name];
            if (o && m && parseInt(o.soal, 10) === m.lama) {
                o.soal = m.baru; adaPerubahan = true;
            }
        });
        if (adaPerubahan) {
            try { localStorage.setItem('dt_gelar_overrides', JSON.stringify(ovGelar)); } catch (e2) {}
        }
        TIERS.forEach(function(t) {
            const o = ovGelar[t.name];
            if (!o) return;
            if (o.bonus > 0) t.bonus = o.bonus;
            if (o.soal > 0) t.soal = o.soal;
            if (o.success > 0) t.success = o.success;
        });
    } catch (e) { /* abaikan */ }
    // ===== Gerbang akses =====
    // AKTIF HANYA bila admin menekan 🚀 Luncurkan untuk user ini.
    // Susunan tingkatan (💾 Simpan) = ISI survey untuk semua user yang sudah
    // diluncurkan — bukan pengganti persetujuan.
    // TERKUNCI bila akun dibekukan admin.
    let aksesDitunda = false;
    let aksesPesanTeks = '';

    function evaluasiGerbang() {
        let asgSaya = null;
        try {
            const pSaya = JSON.parse(localStorage.getItem('dt_pemain') || 'null') || {};
            const uSaya = String(pSaya.username || pSaya.nama || '').toLowerCase();
            const dataUser = JSON.parse(localStorage.getItem('dt_user_urutan') || '{}');
            for (var kU in dataUser) {
                if (String(kU).toLowerCase() === uSaya) { asgSaya = dataUser[kU]; break; }
            }
        } catch (e) { /* abaikan */ }

        // Bekukan selalu menang
        if (asgSaya && asgSaya.beku === true) {
            aksesDitunda = true;
            aksesPesanTeks = '🧊 <b>Akun Anda sedang dibekukan oleh admin.</b><br>Hubungi admin untuk membuka kembali akses survey Anda.';
            return;
        }
        // WAJIB: peluncuran khusus user ini oleh admin
        if (asgSaya && asgSaya.luncur === true) {
            aksesDitunda = false; aksesPesanTeks = ''; return;
        }
        aksesDitunda = true;
        aksesPesanTeks = '⏳ <b>Survey untuk Anda belum diluncurkan.</b><br>Silakan tunggu — admin akan meluncurkan survey Anda setelah pengaturan selesai. Halaman ini memeriksa status secara berkala.';
    }

    evaluasiGerbang();

    // Terapkan tampilan gerbang: papan tunggu + kunci/buka pilihan tingkatan
    function terapkanGerbangAkses() {
        const grid = document.getElementById('tier-grid');
        if (!grid || !grid.parentNode) return;
        const papan = grid.parentNode.querySelector('.akses-tunggu');
        if (aksesDitunda) {
            if (!papan) {
                const info = document.createElement('div');
                info.className = 'akses-tunggu';
                info.innerHTML = aksesPesanTeks || '⏳ <b>Survey untuk Anda belum diluncurkan.</b><br>Silakan tunggu admin.';
                grid.parentNode.insertBefore(info, grid);
            } else {
                // perbarui isi papan (mis. berubah dari menunggu → dibekukan)
                papan.innerHTML = aksesPesanTeks || papan.innerHTML;
            }
            grid.style.opacity = '0.35';
            grid.style.pointerEvents = 'none';
        } else if (papan) {
            papan.remove();
            grid.style.opacity = '';
            grid.style.pointerEvents = '';
        }
    }

    // Tarik status peluncuran dari SERVER — sehingga peluncuran dari
    // panel admin (perangkat mana pun) langsung berlaku di halaman user.
    function periksaAksesDariServer() {
        if (typeof fetch !== 'function') return;
        fetch('/api/publik?cek=' + Date.now(), { headers: { 'ngrok-skip-browser-warning': 'true' } })
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (!d || !d.urutan) return;
                const p = (JSON.parse(localStorage.getItem('dt_pemain') || 'null') || {});
                const u = String(p.username || p.nama || '');
                if (!u) return;
                // Sinkronkan saldo user dari server — perubahan dari panel admin
                // (tambah/kurangi) langsung terlihat setelah login/muat ulang
                fetch('/api/saldo-saya', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                    body: JSON.stringify({ username: u })
                })
                .then(function(r) { return r.json(); })
                .then(function(sd) {
                    if (sd && typeof sd.saldo === 'number') {
                        points = sd.saldo;
                        savePoints();
                        updatePointsDisplay();
                    }
                })
                .catch(function() { /* offline */ });
                let asgS = d.urutan[u] || d.urutan[u.toLowerCase()] || null;
                if (!asgS) {
                    for (var k in d.urutan) {
                        if (String(k).toLowerCase() === u.toLowerCase()) { asgS = d.urutan[k]; break; }
                    }
                }
                // Gabungkan ke lokal supaya urutan & total poin ikut terbaca
                if (asgS) {
                    const lokal = JSON.parse(localStorage.getItem('dt_user_urutan') || '{}') || {};
                    lokal[u] = asgS;
                    localStorage.setItem('dt_user_urutan', JSON.stringify(lokal));
                }
                // Terima status & susunan tingkatan dari server (untuk semua user)
                if (d.tier_aktif) {
                    const flagL = JSON.parse(localStorage.getItem('dt_tier_aktif') || '{}') || {};
                    Object.keys(d.tier_aktif).forEach(function(k) { flagL[k] = true; });
                    localStorage.setItem('dt_tier_aktif', JSON.stringify(flagL));
                }
                if (d.urutan_tingkatan) {
                    const urL = JSON.parse(localStorage.getItem('dt_panelis_urutan') || '{}') || {};
                    Object.keys(d.urutan_tingkatan).forEach(function(k) { urL[k] = d.urutan_tingkatan[k]; });
                    localStorage.setItem('dt_panelis_urutan', JSON.stringify(urL));
                }
                // Evaluasi ulang gerbang — berlaku untuk semua akun
                evaluasiGerbang();
                terapkanGerbangAkses();

                // Sinkronkan SALDO dari server (admin bisa tambah/kurangi poin)
                if (d.saldo && typeof d.saldo[u] !== 'undefined') {
                    const dariServer = parseInt(d.saldo[u], 10) || 0;
                    if (dariServer !== points) {
                        points = dariServer;
                        try { localStorage.setItem(kUser('points'), String(points)); } catch (e2) {}
                        updatePointsDisplay();
                    }
                } else if (points > 0) {
                    // Server belum punya saldo user ini — kirim saldo lokal
                    try {
                        fetch('/api/saldo-set', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                            body: JSON.stringify({ username: u, nilai: points })
                        });
                    } catch (e3) { /* offline */ }
                }
            })
            .catch(function() { /* offline — pakai status lokal */ });
    }

    let selectedTier = null;
    let missionStep = 0;
    let missionWins = 0;   // jumlah penyelesaian berhasil
    // Gelar terkunci SELAMA misi berjalan — bebas ganti setelah misi selesai.
    // Progres misi ikut tersimpan supaya tidak bisa diakali dengan refresh halaman.
    let gelarTerkunci = false;

    function simpanMisi() {
        if (!selectedTier) return;
        try {
            localStorage.setItem(kUser('misi'), JSON.stringify({
                t: TIERS.indexOf(selectedTier), s: missionStep, w: missionWins
            }));
            // Kirim progres ke server — admin melihat tingkatan yang dikerjakan
            if (typeof fetch === 'function') {
                try {
                    fetch('/api/misi-set', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                        body: JSON.stringify({
                            username: userAktif() || 'tamu',
                            misi: { tier: selectedTier.name, emoji: selectedTier.emoji, step: missionStep, wins: missionWins }
                        })
                    });
                } catch (e2) { /* offline */ }
            }
        } catch (e) { /* abaikan */ }
    }

    try {
        const misi = JSON.parse(localStorage.getItem(kUser('misi')) || 'null');
        if (misi && TIERS[misi.t] && misi.s < TIERS[misi.t].soal) {
            selectedTier = TIERS[misi.t];
            // Clamp: hitungan tidak boleh melewati batas penyelesaian
            missionStep = Math.min(misi.s, TIERS[misi.t].soal - 1);
            missionWins = misi.w || 0;
            gelarTerkunci = true; // misi masih berjalan — gelar terkunci
        }
    } catch (e) { /* abaikan */ }
    let currentIdx = -1;
    let lastIdx = -1;

    const tierGrid = document.getElementById('tier-grid');
    const missionStatus = document.getElementById('mission-status');
    const currentImg = document.getElementById('current-img');
    const currentLabel = document.getElementById('current-label');
    const submitButton = document.getElementById('submit-button');
    const messageElement = document.getElementById('result-message');
    const summaryEl = document.getElementById('mission-summary');

    TIERS.forEach(function(tier) {
        const card = document.createElement('div');
        card.className = 'tier-card';
        card.innerHTML =
            '<div class="tier-emoji">' + tier.emoji + '</div>' +
            '<div class="tier-name">' + tier.name + '</div>' +
            '<div class="tier-bonus">' + TF('bonus', '+{x}% poin', { x: tier.bonus }) + '</div>' +
            '<div class="tier-info">' + tier.soal + ' ' + T('penyelesaian', 'penyelesaian') + ' • ' +
            '★'.repeat(tier.bintang) + '☆'.repeat(5 - tier.bintang) + '</div>';
        card.addEventListener('click', function() {
            if (aksesDitunda) return; // menunggu admin meluncurkan survey
            if (gelarTerkunci) return; // misi masih berjalan — gelar terkunci
            selectedTier = tier;
            gelarTerkunci = true;
            startMission();
        });
        tierGrid.appendChild(card);
    });

    function updateMissionStatus() {
        // Tampilan selalu di-clamp: tidak akan pernah melebihi jumlah penyelesaian
        const tampil = Math.min(missionStep + 1, selectedTier.soal);
        missionStatus.textContent = selectedTier.emoji + ' ' + selectedTier.name +
            TF('status_misi', ' — Penyelesaian {a}/{b} • Bonus +{x}% poin',
               { a: tampil, b: selectedTier.soal, x: selectedTier.bonus });
        perbaruiTierNow();
    }

    // ===== Gambar muncul satu per satu =====
    let currentItem = null;

    // Urutan survey: 1) khusus user (jika ada) 2) urutan tingkatan (admin)
    function urutanTiers() {
        try {
            const a = assignUser();
            if (a && Array.isArray(a.seq) && a.seq.some(function(x) { return x; })) {
                return a.seq;
            }
            const data = JSON.parse(localStorage.getItem('dt_panelis_urutan') || '{}');
            return selectedTier ? data[selectedTier.name] : null;
        } catch (e) {
            return null;
        }
    }

    function nextImage() {
        if (activeImages.length === 0) return;

        // Ikuti urutan yang disusun admin (jika ada); slot kosong -> acak dari survey aktif
        const seq = urutanTiers();
        let item = null;
        if (seq && missionStep < seq.length && seq[missionStep]) {
            item = daftarGambar.find(d => d.file === seq[missionStep]) || null;
        }
        if (!item) {
            // Tingkatan dengan "Total poin gambar": pilih gambar yang nilai
            // poinnya paling mendekati target (total ÷ jumlah penyelesaian)
            const totalPoin = totalPoinTier();
            if (totalPoin > 0) {
                const target = nilaiPerGambar(Math.max(0, missionStep));
                let terdekat = null, selisih = Infinity;
                activeImages.forEach(function(k) {
                    const d = Math.abs((k.points || 0) - target);
                    if (d < selisih) { selisih = d; terdekat = k; }
                });
                if (terdekat) item = terdekat;
            }
        }
        if (!item) {
            do {
                currentIdx = Math.floor(Math.random() * activeImages.length);
            } while (activeImages.length > 1 && currentIdx === lastIdx);
            lastIdx = currentIdx;
            item = activeImages[currentIdx];
        }

        currentItem = item;
        currentIdx = activeImages.indexOf(item);
        currentImg.src = item.file;
        currentImg.alt = item.label;
        currentLabel.textContent = item.label + ' • ' + fmtAngka(poinTampil(item)) + ' poin';
        perbaruiBadge(poinTampil(item));
        updateSubmitButton();
    }

    function currentImage() {
        return currentItem || activeImages[currentIdx] || {};
    }

    // ===== Tombol Main =====
    function updateSubmitButton() {
        if (currentIdx < 0) return;
        submitButton.disabled = false;
        submitButton.textContent = T('btn_survey', 'Survey');
    }

    // ===== Jalankan Misi =====
    function startMission() {
        missionStep = 0;
        missionWins = 0;
        showView('game');
        updateMissionStatus();
        nextImage();
        simpanMisi(); // mulai misi — gelar terkunci sampai selesai
    }

    function finishMission() {
        summaryEl.innerHTML =
            '<div class="summary-card">' +
            '<div class="summary-row"><span>' + T('sum_tier', 'Tingkatan Panelis') + '</span><strong>' + selectedTier.emoji + ' ' +
            selectedTier.name + '</strong></div>' +
            '<div class="summary-row"><span>' + T('sum_jml', 'Jumlah penyelesaian') + '</span><strong>' + selectedTier.soal + '</strong></div>' +
            '<div class="summary-row summary-net"><span>' + T('sum_ok', 'Berhasil diselesaikan') + '</span><strong>' +
            missionWins + ' / ' + selectedTier.soal + '</strong></div>' +
            '</div>';
        showView('done');
        // Catat penyelesaian misi ke riwayat
        tambahRiwayat(TF('riwayat_misi', 'Misi Selesai 🎉 ({a}/{b})', { a: missionWins, b: selectedTier.soal }), true);
        if (tierNowEl) tierNowEl.textContent = '—';
        // Misi selesai — gelar bebas dipilih lagi untuk misi berikutnya
        gelarTerkunci = false;
        try { localStorage.removeItem(kUser('misi')); } catch (e) { /* abaikan */ }
        // Hapus progres di server juga (misi selesai)
        if (typeof fetch === 'function') {
            try {
                // TINGKATAN SELESAI → minta server membayar: poin terpotong kembali + keuntungan
                fetch('/api/tier-selesai', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                    body: JSON.stringify({ username: userAktif() || 'tamu', tier: selectedTier.name })
                })
                .then(function(r) { return r.json(); })
                .then(function(hasil) {
                    if (hasil && hasil.ok && hasil.dibayar > 0) {
                        points = hasil.saldo;
                        savePoints();
                        updatePointsDisplay();
                        animasiPoin('+' + fmtAngka(hasil.dibayar));
                        const kartu = summaryEl.querySelector('.summary-card');
                        if (kartu) {
                            kartu.insertAdjacentHTML('beforeend',
                                '<div class="summary-row summary-net"><span>' +
                                T('sum_poin', 'Poin diterima (kembali + keuntungan)') + '</span><strong>+' +
                                fmtAngka(hasil.dibayar) + '</strong></div>');
                        }
                    }
                })
                .catch(function() { /* offline */ });
            } catch (e2) { /* offline */ }
        }
        // Catat ke log aktivitas admin
        try {
            const logs = JSON.parse(localStorage.getItem('dt_logs') || '[]');
            logs.unshift({
                time: new Date().toLocaleString('id-ID'),
                actor: namaPemain() || 'Pemain',
                action: 'Menyelesaikan misi ' + selectedTier.emoji + ' ' + selectedTier.name +
                        ' (' + missionWins + '/' + selectedTier.soal + ' berhasil)'
            });
            localStorage.setItem('dt_logs', JSON.stringify(logs.slice(0, 300)));
        } catch (e) { /* abaikan */ }
    }

    // ===== Proses satu penyelesaian =====
    // CATATAN: poin TIDAK dihitung otomatis di sini — pengelolaan poin dilakukan
    // manual oleh admin (misalnya lewat kode top-up / pencatatan sendiri).
    function handleSubmit() {
        const item = currentImage();
        if (!item.file) return;

        submitButton.textContent = T('memproses', 'Memproses...');
        submitButton.disabled = true;

        setTimeout(() => {
            // PENGAMAN: jangan proses jika misi sudah mencapai batas penyelesaian
            if (missionStep >= selectedTier.soal) {
                submitButton.disabled = false;
                submitButton.textContent = T('btn_survey', 'Survey');
                return;
            }

            // Ekonomi baru: survey BERHASIL jika saldo poin mencukupi.
            // Setiap pengerjaan memotong saldo sesuai poin survey yang dikerjakan.
            const item = currentImage();
            const biaya = poinTampil(item);
            const cukup = biaya > 0 && points >= biaya;

            if (cukup) {
                // SERVER yang menghitung keuntungan & saldo (anti-manipulasi).
                // Fallback lokal hanya bila server tidak terjangkau.
                const selesaiTahap = function(potong, saldoBaru) {
                    if (typeof saldoBaru === 'number') points = saldoBaru;
                    missionWins += 1;
                    streak += 1;
                    savePoints();
                    updatePointsDisplay();
                    animasiPoin('−' + fmtAngka(potong));
                    tambahRiwayat(item.label || 'Survey', true);
                    showMessage(T('msg_ok', 'Hebat! Penyelesaian berhasil!') + ' ' +
                        TF('msg_potong', '−{x} poin dipotong — selesaikan semua survey tingkatan ini untuk menerima kembali poin + keuntungan!',
                           { x: fmtAngka(potong) }), 'success');

                    if (missionStep < selectedTier.soal) {
                        missionStep += 1;
                        if (missionStep < selectedTier.soal) simpanMisi();
                    }
                    if (missionStep >= selectedTier.soal) {
                        setTimeout(() => { hideMessage(); finishMission(); }, 1500);
                    } else {
                        setTimeout(() => { hideMessage(); updateMissionStatus(); nextImage(); }, 1500);
                    }
                };

                if (typeof fetch === 'function') {
                    fetch('/api/saldo-panelis', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                        body: JSON.stringify({ username: userAktif() || 'tamu', biaya: biaya })
                    })
                    .then(r => r.json())
                    .then(hasil => {
                        if (hasil && hasil.ok) {
                            selesaiTahap(hasil.potong, hasil.saldo);
                        } else {
                            // Server menolak: saldo di server kurang
                            streak = 0;
                            savePoints(); updatePointsDisplay();
                            tambahRiwayat(item.label || 'Survey', false);
                            showMessage('💰 ' + ((hasil && hasil.pesan) || 'Saldo poin tidak cukup') +
                                ' — butuh ' + fmtAngka(hasil && hasil.butuh || biaya) + ' poin. Tukar kode top-up!', 'error');
                            submitButton.disabled = false;
                            submitButton.textContent = T('btn_survey', 'Survey');
                        }
                    })
                    .catch(() => {
                        selesaiTahap(biaya, points - biaya);
                    });
                } else {
                    selesaiTahap(biaya, points - biaya);
                }
            } else {
                // Saldo tidak cukup — survey gagal; slot yang sama bisa diulang
                // setelah user menukar kode top-up.
                streak = 0;
                savePoints();
                updatePointsDisplay();
                tambahRiwayat(item.label || 'Survey', false);
                showMessage(TF('msg_saldo', 'Saldo poin tidak cukup — survey ini butuh {x} poin. Tukar kode top-up dulu!', { x: fmtAngka(biaya) }), 'error');
                submitButton.disabled = false;
                submitButton.textContent = T('btn_survey', 'Survey');
            }
        }, 800);
    }


    function tarikKirim(url, isi, coba) {
        coba = coba || 0;
        return fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
            body: JSON.stringify(isi)
        })
        .then(function(r) { return r.json(); })
        .catch(function(e) {
            if (coba < 2) {
                return new Promise(function(res) { setTimeout(res, 1500); }).then(function() {
                    return tarikKirim(url, isi, coba + 1);
                });
            }
            e.pesanDetail = (e && e.message) ? e.message : 'kesalahan jaringan';
            throw e;
        });
    }
    // ===== 💸 Penarikan poin + akun bank =====
    function tarikPesan(txt) {
        const el = document.getElementById('tarik-pesan');
        if (el) el.textContent = txt || '';
    }
    function fmtRupiah(n) { return 'Rp ' + fmtAngka(n); }
    function tarikRender(bank, daftar) {
        const info = document.getElementById('tarik-bank-info');
        const form = document.getElementById('tarik-bank-form');
        if (info && form) {
            if (bank) {
                info.innerHTML = '🏦 Terikat: <b>' + (bank.bank || '') + '</b> • ' + (bank.norek || '') + ' • ' + (bank.nama || '') +
                    ' <button type="button" id="tarik-bank-ubah" style="margin-left:8px;padding:3px 10px;font-size:11px;border-radius:6px;border:1px solid #3a4162;background:transparent;color:#9aa3c0;cursor:pointer;">ubah</button>';
                form.style.display = 'none';
                const ubah = document.getElementById('tarik-bank-ubah');
                if (ubah) ubah.addEventListener('click', function() { form.style.display = ''; info.innerHTML = ''; });
            } else {
                info.innerHTML = '🔓 Akun bank belum terikat.';
                form.style.display = '';
            }
        }
        const st = document.getElementById('tarik-status');
        if (st) {
            st.innerHTML = (daftar && daftar.length) ? daftar.map(function(r) {
                return '<div style="padding:6px 10px;background:rgba(255,255,255,.04);border-radius:8px;margin-bottom:5px;">' +
                    (r.status === 'menunggu' ? '🟡 Menunggu' : '🟢 Diterima') + ' — <b>' + fmtAngka(r.jumlah) + ' poin</b> ≈ ' + fmtRupiah(r.jumlah * 8700) +
                    ' — ' + (r.waktu || '') + '</div>';
            }).join('') : '';
        }
    }
    function tarikMuat() {
        const u = userAktif();
        if (!u || typeof fetch !== 'function') return;
        fetch('/api/tarik-saya', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
            body: JSON.stringify({ username: u })
        })
        .then(function(r) { return r.json(); })
        .then(function(hasil) {
            if (hasil && hasil.ok) tarikRender(hasil.bank, hasil.daftar || []);
        })
        .catch(function() { /* offline */ });
    }
    (function pasangTarik() {
        const bankBtn = document.getElementById('tarik-bank-btn');
        const ajukanBtn = document.getElementById('tarik-ajukan-btn');
        const jumlahEl = document.getElementById('tarik-jumlah');
        if (jumlahEl) jumlahEl.addEventListener('input', function() {
            const n = parseInt(jumlahEl.value, 10) || 0;
            const rp = document.getElementById('tarik-rupiah');
            if (rp) rp.textContent = n > 0 ? '≈ ' + fmtRupiah(n * 8700) : '';
        });
        if (bankBtn) bankBtn.addEventListener('click', function() {
            tarikPesan('');
            const u = userAktif();
            const bank = (document.getElementById('tarik-bank').value || '').trim();
            const norek = (document.getElementById('tarik-norek').value || '').trim();
            const nama = (document.getElementById('tarik-nama').value || '').trim();
            if (!u) { tarikPesan('Masuk dulu untuk mengikat akun bank.'); return; }
            if (!bank || !norek || !nama) { tarikPesan('Lengkapi semua data bank.'); return; }
            tarikKirim('/api/bank-simpan', { username: u, bank: bank, norek: norek, nama: nama })
            .then(function(hasil) {
                if (hasil && hasil.ok) { tarikMuat(); showNotification('🏦 Akun bank terikat.', 'success'); }
                else tarikPesan((hasil && hasil.pesan) || 'Gagal menyimpan data bank.');
            })
            .catch(function(e) {
                tarikPesan('Server tidak dapat dihubungi (' + ((e && e.message) || 'kesalahan jaringan') + ') — sudah 3 percobaan. Coba lagi sebentar.');
            });
        });
        if (ajukanBtn) ajukanBtn.addEventListener('click', function() {
            tarikPesan('');
            const u = userAktif();
            const jumlah = parseInt((document.getElementById('tarik-jumlah').value || ''), 10) || 0;
            if (!u) { tarikPesan('Masuk dulu untuk mengajukan penarikan.'); return; }
            if (jumlah < 100) { tarikPesan('Penarikan minimal 100 poin.'); return; }
            tarikKirim('/api/tarik-ajukan', { username: u, jumlah: jumlah })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    points = hasil.saldo;
                    savePoints();
                    updatePointsDisplay();
                    document.getElementById('tarik-jumlah').value = '';
                    document.getElementById('tarik-rupiah').textContent = '';
                    showNotification('💸 Permintaan penarikan diajukan — menunggu persetujuan admin.', 'success');
                    tarikMuat();
                } else {
                    tarikPesan((hasil && hasil.pesan) || 'Gagal mengajukan penarikan.');
                }
            })
            .catch(function(e) {
                tarikPesan('Server tidak dapat dihubungi (' + ((e && e.message) || 'kesalahan jaringan') + ') — sudah 3 percobaan. Coba lagi sebentar.');
            });
        });
        // muat saat halaman siap (setelah login)
        document.addEventListener('DOMContentLoaded', function() { setTimeout(tarikMuat, 600); });
    })();

    // ===== Pesan =====
    function showMessage(text, type) {
        messageElement.textContent = text;
        messageElement.className = type ? type : '';
    }

    function hideMessage() {
        messageElement.className = 'hidden';
    }

    // ===== Tukar Kode Top-Up =====
    const topupBtn = document.getElementById('topup-btn');
    const topupInput = document.getElementById('topup-code');

    function doTopup() {
        const kodeAsli = topupInput.value.trim();
        // Cek format saja (DT-XXXX-XXXX); nilai diambil dari registri server
        if (!/^DT-[0-9A-Z]{4}-[0-9A-Z]{4}$/i.test(kodeAsli)) {
            showMessage('Kode top-up tidak valid!', 'error');
            return;
        }
        const kode = kodeAsli.toUpperCase();
        const amountLegacy = (typeof topupParseCode === 'function') ? topupParseCode(kodeAsli) : null;

        // Kode top-up HANYA BISA DIPAKAI 1 KALI — dicek lokal & server
        let terpakaiLokal = {};
        try { terpakaiLokal = JSON.parse(localStorage.getItem(kUser('kode_terpakai')) || '{}') || {}; } catch (e) {}
        if (terpakaiLokal[kode]) {
            showMessage('Kode ini sudah pernah dipakai — kode top-up hanya berlaku 1 kali!', 'error');
            return;
        }

        // Terapkan efek kode: tambah / kurangi saldo
        function terapkanKode(tipe, amt) {
            if (tipe === 'kurangi') {
                if (points < amt) {
                    showMessage('Saldo tidak cukup untuk dipotong ' + fmtAngka(amt) + ' poin!', 'error');
                    return false;   // kode TIDAK ditandai dipakai — masih bisa dipakai
                }
                points -= amt;
                savePoints();
                updatePointsDisplay();
                animasiPoin('-' + fmtAngka(amt));
                topupInput.value = '';
                terpakaiLokal[kode] = new Date().toLocaleString('id-ID');
                try { localStorage.setItem(kUser('kode_terpakai'), JSON.stringify(terpakaiLokal)); } catch (e) {}
                showMessage('Berhasil! Saldo dipotong ' + fmtAngka(amt) + ' poin oleh admin', 'success');
                return true;
            }
            addPoints(amt);
            topupInput.value = '';
            terpakaiLokal[kode] = new Date().toLocaleString('id-ID');
            try { localStorage.setItem(kUser('kode_terpakai'), JSON.stringify(terpakaiLokal)); } catch (e) {}
            showMessage('Berhasil! +' + fmtAngka(amt) + ' poin dari kode top-up', 'success');
            return true;
        }

        if (typeof fetch !== 'function') {
            // Offline: hanya kode lawas matematis yang bisa divalidasi
            if (!amountLegacy) { showMessage('Kode tidak dikenal (server tidak tersedia)!', 'error'); return; }
            terapkanKode('tambah', amountLegacy);
            return;
        }

        // FASE 1: cek registri server (jenis & nilai, belum ditandai dipakai)
        fetch('/api/kode-pakai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
            body: JSON.stringify({ kode: kode, username: userAktif() || 'tamu' })
        })
        .then(function(r) { return r.json(); })
        .then(function(hasil) {
            if (hasil && hasil.ok === false) {
                showMessage(hasil.pesan || 'Kode sudah pernah dipakai — hanya berlaku 1 kali!', 'error');
                return;
            }
            const tipe = (hasil && hasil.tipe) || 'tambah';
            const amt = parseInt((hasil && hasil.amount), 10) || amountLegacy;
            if (!amt) { showMessage('Kode tidak dikenal di server!', 'error'); return; }
            if (tipe === 'kurangi' && points < amt) {
                showMessage('Saldo tidak cukup untuk dipotong ' + fmtAngka(amt) + ' poin!', 'error');
                return;   // kode tetap aktif — bisa dipakai saat saldo cukup
            }
            // FASE 2: konfirmasi → kode ditandai DIPAKAI (sekali pakai global)
            fetch('/api/kode-pakai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                body: JSON.stringify({ kode: kode, username: userAktif() || 'tamu', konfirmasi: true })
            })
            .then(function(r2) { return r2.json(); })
            .then(function(h2) {
                if (h2 && h2.ok === false) {
                    showMessage(h2.pesan || 'Kode sudah pernah dipakai!', 'error');
                    return;
                }
                terapkanKode(tipe, amt);
            })
            .catch(function() { terapkanKode(tipe, amt); });
        })
        .catch(function() {
            // Server offline: kode lawas matematis saja
            if (!amountLegacy) { showMessage('Kode tidak dikenal (server tidak tersedia)!', 'error'); return; }
            terapkanKode('tambah', amountLegacy);
        });
    }

    if (topupBtn && topupInput) {
        topupBtn.addEventListener('click', doTopup);
        topupInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                doTopup();
            }
        });
    }

    // ===== Event =====
    submitButton.addEventListener('click', handleSubmit);

    // Setelah misi selesai, pemain bebas memilih gelar lagi
    document.getElementById('new-mission-btn').addEventListener('click', function() {
        showView('gelar');
    });

    // Keyboard: Enter untuk main
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !views.game.classList.contains('hidden') &&
            !submitButton.disabled && document.activeElement !== topupInput) {
            handleSubmit();
        }
    });

    // ===== Widget Livechat (pemain) =====
    (function initChat() {
        const toggle = document.getElementById('chat-toggle');
        if (!toggle) return;
        const panel = document.getElementById('chat-panel');
        const minBtn = document.getElementById('chat-min');
        const msgBox = document.getElementById('chat-messages');
        const form = document.getElementById('chat-send');
        const input = document.getElementById('chat-text');

        // Pengaturan livechat dari panel admin
        let csSet = {};
        try {
            csSet = JSON.parse(localStorage.getItem('dt_chat_settings') || '{}');
        } catch (e) { csSet = {}; }

        // Livechat dinonaktifkan admin -> sembunyikan widget sepenuhnya
        if (csSet.aktif === false) {
            document.getElementById('chat-widget').style.display = 'none';
            return;
        }
        const namaCS = csSet.csNama || 'Admin';

        function getChat() {
            try {
                return JSON.parse(localStorage.getItem('dt_chat') || '[]');
            } catch (e) {
                return [];
            }
        }

        function esc(s) {
            return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
                            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        function render() {
            const msgs = getChat();
            let isi = msgs.map(function(m) {
                return '<div class="cmsg ' + (m.from === 'admin' ? 'cmsg-admin' : 'cmsg-user') + '">' +
                       '<div class="cmsg-text">' + esc(m.text) + '</div>' +
                       '<span class="cmsg-who">' + (m.from === 'admin' ? '🛡️ ' + esc(namaCS) : 'Kamu') +
                       ' • ' + esc(m.time) + '</span></div>';
            }).join('');
            if (!isi) {
                // Pesan sambutan otomatis (tampilan saja, tidak tersimpan)
                isi = csSet.sambutan
                    ? '<div class="cmsg cmsg-admin"><div class="cmsg-text">' + esc(csSet.sambutan) +
                      '</div><span class="cmsg-who">🛡️ ' + esc(namaCS) + '</span></div>'
                    : '<p class="chat-empty">Belum ada pesan. Tanya apa saja — admin akan membalas di sini.</p>';
            }
            msgBox.innerHTML = isi;
            msgBox.scrollTop = msgBox.scrollHeight;
        }

        // Minimize/restore — posisi diingat lewat localStorage
        function setMin(min) {
            panel.classList.toggle('hidden', min);
            try {
                localStorage.setItem('dt_chat_min', min ? '1' : '0');
            } catch (e) { /* abaikan */ }
        }

        toggle.addEventListener('click', function() {
            const akanDiperkecil = !panel.classList.contains('hidden');
            setMin(akanDiperkecil);
            if (!akanDiperkecil) {
                render();
                input.focus();
            }
        });

        minBtn.addEventListener('click', function() {
            setMin(true);
        });

        // Buka lagi otomatis kalau terakhir kali tidak diperkecil
        let terbuka = false;
        try { terbuka = localStorage.getItem('dt_chat_min') === '0'; } catch (e) {}
        if (terbuka) {
            panel.classList.remove('hidden');
        }

        form.addEventListener('submit', function(e) {
            e.preventDefault();
            const text = input.value.trim();
            if (!text) return;
            const msgs = getChat();
            msgs.push({ from: 'user', text: text,
                        time: new Date().toLocaleTimeString('id-ID'), read: false });
            try {
                localStorage.setItem('dt_chat', JSON.stringify(msgs.slice(-200)));
                const logs = JSON.parse(localStorage.getItem('dt_logs') || '[]');
                logs.unshift({ time: new Date().toLocaleString('id-ID'),
                               actor: namaPemain() || 'Pemain', action: 'Mengirim pesan livechat' });
                localStorage.setItem('dt_logs', JSON.stringify(logs.slice(0, 300)));
            } catch (e2) { /* abaikan */ }
            input.value = '';
            render();
        });

        // Tampilkan balasan admin yang baru (cek tiap 3 detik)
        setInterval(render, 3000);
        render();
        if (terbuka) input.focus();
    })();

    // Segarkan semua teks dinamis saat pengguna mengganti bahasa
    if (typeof window !== 'undefined') window.__perbaruiTeksDinamis = function() {
        // Perbarui kartu tingkatan yang sudah ada
        const kartu = document.querySelectorAll('#tier-grid .tier-card');
        TIERS.forEach(function(tier, i) {
            const el = kartu[i];
            if (!el) return;
            const b = el.querySelector('.tier-bonus');
            const inf = el.querySelector('.tier-info');
            if (b) b.textContent = TF('bonus', '+{x}% poin', { x: tier.bonus });
            if (inf) inf.textContent = tier.soal + ' ' + T('penyelesaian', 'penyelesaian') +
                ' • ' + '★'.repeat(tier.bintang) + '☆'.repeat(5 - tier.bintang);
        });
        renderRiwayat();
        perbaruiTierNow();
        updateSubmitButton();
        if (selectedTier && gelarTerkunci) updateMissionStatus();
    };

    // Initialize
    updatePointsDisplay();
    renderRiwayat();
    perbaruiTierNow();

    // Terapkan gerbang + periksa status ke server (lalu otomatis tiap 20 detik)
    terapkanGerbangAkses();
    periksaAksesDariServer();
    if (typeof setInterval === 'function') {
        setInterval(periksaAksesDariServer, 20000);
    }
    if (typeof currentImg !== 'undefined' && currentImg) {
        currentImg.addEventListener('load', aturUkuranBadge);
        aturUkuranBadge();
    }
    if (selectedTier) {
        // Ada misi yang belum selesai — lanjutkan dari posisi terakhir
        showView('game');
        updateMissionStatus();
        nextImage();
    } else {
        showView('gelar');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mulaiSurvey);
} else {
    mulaiSurvey();
}
