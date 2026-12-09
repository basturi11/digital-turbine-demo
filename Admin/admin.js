function mulaiAdmin() {
    // ===== Konstanta bersama =====
    const PERMS = ['dashboard', 'images', 'settings', 'topup', 'users', 'livechat', 'logs', 'roles', 'hapus_user', 'otp_email', 'otp_hp'];
    const NAV_LABELS = {
        dashboard: 'Dashboard', images: 'Kelola Survey', settings: 'Pengaturan',
        topup: 'Top-Up Poin', users: 'Manajemen User', livechat: 'Livechat',
        logs: 'Log', roles: '⚙️ Pengaturan Role',
        hapus_user: '🗑️ Hapus User (aksi)',
        otp_email: '📧 OTP Email (gateway)',
        otp_hp: '📱 OTP HP (gateway)'
    };

    // Header untuk panggilan API admin (membawa kunci rahasia)
    function kepalaAdmin() {
        const h = { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' };
        try {
            const k = JSON.parse(localStorage.getItem('dt_admin_kunci') || '{}');
            if (k && k.kunci) h['x-admin-key'] = k.kunci;
        } catch (e) { /* abaikan */ }
        return h;
    }

    // Label menu mengikuti bahasa terpilih (kamus di bahasa.js)
    function labelNav(p) {
        try {
            if (typeof dtT === 'function') {
                const v = dtT('nav_' + p, null);
                if (v) return v;
            }
        } catch (e) { /* abaikan */ }
        return NAV_LABELS[p];
    }
    const ACCOUNTS_KEY = 'dt_admin_accounts';
    const ROLES_KEY = 'dt_roles';
    const OVERRIDES_KEY = 'dt_stock_overrides';
    const SESSION_KEY = 'dt_admin_session';
    const LOGS_KEY = 'dt_logs';
    const CHAT_KEY = 'dt_chat';

    function loadJSON(key, fallback) {
        try {
            const v = JSON.parse(localStorage.getItem(key));
            return (v === null || v === undefined) ? fallback : v;
        } catch (e) {
            return fallback;
        }
    }

    function saveJSON(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* penuh */ }
    }

    function addLog(actor, action) {
        // Log terpusat di server — bisa dibedakan per akun admin
        try {
            fetch('/api/log-tambah', { method: 'POST', headers: kepalaAdmin(),
                body: JSON.stringify({ actor: actor, action: action }) });
        } catch (e) { /* offline */ }
        // Cermin lokal untuk tampilan offline
        const logs = loadJSON(LOGS_KEY, []);
        logs.unshift({ time: new Date().toLocaleString('id-ID'), actor: actor, action: action });
        saveJSON(LOGS_KEY, logs.slice(0, 300));
    }

    // Cache log dari server (per akun admin)
    let logServer = [];
    function muatLogServer(selesai) {
        fetch('/api/log-lihat', { headers: kepalaAdmin() })
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (d && d.ok && Array.isArray(d.logs)) logServer = d.logs;
                if (selesai) selesai(true);
            })
            .catch(function() { if (selesai) selesai(false); });
    }

    // ===== Role =====
    function defaultRoles() {
        const all = {};
        PERMS.forEach(p => all[p] = true);
        const adminPerms = {
            dashboard: true, images: true, settings: true, topup: true,
            users: true, livechat: false, logs: true, roles: false,
            hapus_user: false, otp_email: false, otp_hp: false
        };
        const csPerms = {
            dashboard: false, images: false, settings: false, topup: false,
            users: false, livechat: true, logs: true, roles: false,
            hapus_user: false, otp_email: false, otp_hp: false
        };
        return [
            { name: 'Super Admin', perms: all, locked: true },
            { name: 'Admin', perms: adminPerms },
            { name: 'Layanan Pelanggan', perms: csPerms },
        ];
    }

    let roles = loadJSON(ROLES_KEY, null);
    if (!Array.isArray(roles)) roles = [];
    // Pastikan ketiga role bawaan selalu tersedia
    defaultRoles().forEach(function(dr) {
        if (!roles.some(r => r && r.name === dr.name)) roles.push(dr);
    });
    // Super Admin selalu terkunci & berakses penuh
    const sa = roles.find(r => r.name === 'Super Admin');
    if (sa) {
        sa.locked = true;
        PERMS.forEach(p => sa.perms[p] = true);
    }
    saveJSON(ROLES_KEY, roles);

    function defaultAccounts() {
        return [{ username: 'superadmin', password: 'admin123', role: 'Super Admin' }];
    }

    let accounts = loadJSON(ACCOUNTS_KEY, null);
    if (!Array.isArray(accounts) || !accounts.length) accounts = defaultAccounts();

    // Akun demo — disemaikan SEKALI saja (setelah itu bebas dihapus/diubah)
    const DEMO_AKUN = [
        { username: 'admin-demo', password: 'demo123', role: 'Admin', demo: true },
        { username: 'cs-demo', password: 'demo123', role: 'Layanan Pelanggan', demo: true },
    ];
    if (!loadJSON('dt_demo_seeded', false)) {
        DEMO_AKUN.forEach(function(d) {
            if (!accounts.some(a => a.username === d.username)) accounts.push({ ...d });
        });
        saveJSON('dt_demo_seeded', true);
    }
    saveJSON(ACCOUNTS_KEY, accounts);

    // Bersihkan sisa role 'Admin 1'..'Admin 5' (fitur dicabut) jika tidak dipakai akun
    (function() {
        const dipakaiRole = {};
        accounts.forEach(function(a) { dipakaiRole[a.role] = true; });
        const sebelum = roles.length;
        roles = roles.filter(function(r) {
            if (r && /^Admin [1-5]$/.test(r.name) && !dipakaiRole[r.name]) return false;
            return true;
        });
        if (roles.length !== sebelum) saveJSON(ROLES_KEY, roles);
    })();

    // ===== Sinkron akun admin dengan BERKAS server (data/admin-akun.json) =====
    // Berkas = sumber kebenaran: ubah lewat Notepad → langsung berlaku.
    function segarkanAkunAdmin(selesai) {
        fetch('/api/admin-akun', { headers: kepalaAdmin() })
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (!d || !Array.isArray(d.akun)) { if (selesai) selesai(false); return; }
                const peta = {};
                let berubah = false;
                d.akun.forEach(function(a) {
                    const k = String(a.username).toLowerCase();
                    const ada = accounts.find(x => String(x.username).toLowerCase() === k);
                    if (ada) {
                        // BERKAS = sumber kebenaran: sandi & role mengikuti berkas
                        if (ada.password !== a.password || ada.role !== a.role) {
                            ada.password = a.password; ada.role = a.role; berubah = true;
                        }
                    } else {
                        accounts.push({ username: a.username, password: a.password, role: a.role });
                        peta[k] = true; berubah = true;
                    }
                });
                // Akun lokal yang belum ada di berkas → didaftarkan ke berkas
                accounts.forEach(function(a) {
                    const k = String(a.username).toLowerCase();
                    if (!peta[k]) {
                        kirimAdminAkunSimpan('', { username: a.username, password: a.password, role: a.role });
                        peta[k] = true; berubah = true;
                    }
                });
                if (berubah) saveJSON(ACCOUNTS_KEY, accounts);
                if (selesai) selesai(true);
            })
            .catch(function() { if (selesai) selesai(false); });
    }
    function kirimAdminAkunSimpan(akunLama, entri) {
        try {
            fetch('/api/admin-akun-simpan', {
                method: 'POST', headers: kepalaAdmin(),
                body: JSON.stringify({ akunLama: akunLama || '', akun: entri })
            });
        } catch (e) { /* offline */ }
    }
    function kirimAdminAkunHapus(username) {
        try {
            fetch('/api/admin-akun-hapus', { method: 'POST', headers: kepalaAdmin(), body: JSON.stringify({ username: username }) });
        } catch (e) { /* offline */ }
    }
    segarkanAkunAdmin();   // tarik berkas → perubahan Notepad langsung berlaku

    // ===== SESI: kedaluwarsa otomatis (Super Admin bebas) =====
    const SESI_MASA_MS = 8 * 60 * 60 * 1000;   // 8 jam tanpa aktivitas
    function sesiKedaluwarsa(s) {
        if (!s) return true;
        if (s.role === 'Super Admin') return false;   // superadmin: tidak pernah kedaluwarsa
        return Date.now() - (s.waktuMasuk || 0) > SESI_MASA_MS;
    }
    let session = null;
    try {
        const s = loadJSON(SESSION_KEY, null);
        if (s && !sesiKedaluwarsa(s)) session = s;
        else localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* abaikan */ }
    // Aktivitas memperpanjang sesi (maks 1x per menit agar hemat)
    let _aktTerakhir = 0;
    ['click', 'keydown'].forEach(function(ev) {
        document.addEventListener(ev, function() {
            if (!session || session.role === 'Super Admin') return;
            const n = Date.now();
            if (n - _aktTerakhir < 60000) return;
            _aktTerakhir = n;
            session.waktuMasuk = n;
            saveJSON(SESSION_KEY, session);
        }, { passive: true });
    });

    function getRole(name) { return roles.find(r => r.name === name); }

    function hasPerm(perm) {
        if (!session) return false;
        const r = getRole(session.role);
        return !!(r && r.perms && r.perms[perm]);
    }

    // ===== Navigation (dengan cek hak akses) =====
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const sectionId = this.getAttribute('data-section');
            if (session && !hasPerm(sectionId)) {
                showNotification('Role "' + session.role + '" tidak punya akses ke menu ini!', 'error');
                return;
            }
            // Update active button
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            // Show corresponding section
            document.querySelectorAll('.admin-section').forEach(section => {
                section.classList.remove('active');
            });
            document.getElementById(sectionId + '-section').classList.add('active');

            if (sectionId === 'dashboard') {
                // Dashboard selalu menampilkan data terbaru dari server
                users = muatUserTerdaftar();
                updateDashboard();
                segarkanDariServer(function() {
                    users = muatUserTerdaftar();
                    updateUserTable();
                    updateDashboard();
                });
            }
            if (sectionId === 'livechat') { markChatRead(); renderAdminChat(); }
            if (sectionId === 'logs') segarkanLog();
            if (sectionId === 'users') renderTarik();
            if (sectionId === 'roles') renderRoles();
            if (sectionId === 'users') {
                users = muatUserTerdaftar();   // selalu segar saat menu dibuka
                updateUserTable();
                updateDashboard();
                segarkanDariServer(function() {   // akun dari perangkat lain ikut tampil
                    users = muatUserTerdaftar();
                    updateUserTable();
                    updateDashboard();
                });
            }
        });
    });

    // ===== Login / Logout =====
    const loginOverlay = document.getElementById('login-overlay');
    const adminApp = document.getElementById('admin-app');

    function applySession() {
        if (session) {
            loginOverlay.classList.add('hidden');
            adminApp.classList.remove('hidden');
            document.getElementById('session-info').textContent = '👤 ' + session.username + ' — ' + session.role;
            applyPermissions();
        } else {
            loginOverlay.classList.remove('hidden');
            adminApp.classList.add('hidden');
        }
    }

    function applyPermissions() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            const sec = btn.getAttribute('data-section');
            btn.style.display = hasPerm(sec) ? '' : 'none';
        });
        // Gerbang izin gateway OTP (email & HP)
        try { terapkanAksesGateway(); } catch (e) { /* fungsi belum terpasang */ }
        const active = document.querySelector('.nav-btn.active');
        if (active && active.style.display === 'none') {
            const dash = document.querySelector('.nav-btn[data-section="dashboard"]');
            if (dash) dash.click();
        }
    }

    document.getElementById('login-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const u = document.getElementById('login-username').value.trim().toLowerCase();
        const p = document.getElementById('login-password').value;
        const acc = accounts.find(a => String(a.username).toLowerCase() === u && a.password === p);
        const err = document.getElementById('login-error');
        if (!acc) {
            // Tidak ada di salinan lokal → cek BERKAS data/admin-akun.json
            // (perubahan lewat Notepad langsung berlaku untuk login)
            fetch('/api/admin-login', {
                method: 'POST', headers: kepalaAdmin(),
                body: JSON.stringify({ username: u, password: p })
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    const a = hasil.akun;
                    const idx = accounts.findIndex(x => String(x.username).toLowerCase() === String(a.username).toLowerCase());
                    const entri = { username: a.username, password: p, role: a.role };
                    if (idx >= 0) accounts[idx] = entri; else accounts.push(entri);
                    saveJSON(ACCOUNTS_KEY, accounts);
                    session = { username: a.username, role: a.role, waktuMasuk: Date.now() };
                    saveJSON(SESSION_KEY, session);
                    addLog(a.username, 'Masuk ke panel admin (role: ' + a.role + ')');
                    applySession();
                    renderLogs(); renderRoles(); renderAdminChat();
                } else {
                    err.textContent = 'Nama pengguna atau kata sandi salah!';
                    err.classList.remove('hidden');
                }
            })
            .catch(function() {
                err.textContent = 'Nama pengguna atau kata sandi salah!';
                err.classList.remove('hidden');
            });
            return;
        }
        err.classList.add('hidden');
        session = { username: acc.username, role: acc.role, waktuMasuk: Date.now() };
        saveJSON(SESSION_KEY, session);
        addLog(acc.username, 'Masuk ke panel admin (role: ' + acc.role + ')');
        applySession();
        renderLogs();
        renderRoles();
        renderAdminChat();
    });

    document.getElementById('logout-btn').addEventListener('click', function() {
        if (session) addLog(session.username, 'Keluar dari panel admin');
        session = null;
        localStorage.removeItem(SESSION_KEY);
        applySession();
    });

    // Mock data and functions
    // ===== Stok Gambar (dimuat dari images/config.js) =====
    let stock = [];
    let stockDrafts = []; // gambar baru (draft, perlu disalin manual ke folder images/)

    function muatStockDariConfig() {
        stock = (typeof GAME_IMAGES !== 'undefined' ? GAME_IMAGES : []).map(x => ({ ...x }));
        applyOverrides();
    }
    muatStockDariConfig();

    // ===== Penyembuhan mandiri: kalau config gagal dimuat, coba lagi otomatis =====
    function tampilkanBannerConfig() {
        if (document.querySelector('.config-warning')) return;
        const banner = document.createElement('div');
        banner.className = 'config-warning';
        banner.appendChild(document.createTextNode(
            '⚠️ config.js gagal dimuat — daftar survey kosong di sesi ini. File di komputer masih aman. ' +
            'Tips: buka panel ini langsung di Chrome (klik dua kali filenya), bukan lewat pratinjau. '));
        const reloadBtn = document.createElement('button');
        reloadBtn.type = 'button';
        reloadBtn.textContent = '🔄 Muat Ulang Halaman';
        reloadBtn.addEventListener('click', function() { location.reload(); });
        banner.appendChild(reloadBtn);
        if (typeof window.showDirectoryPicker === 'function') {
            const folderBtn = document.createElement('button');
            folderBtn.type = 'button';
            folderBtn.textContent = '🔌 Pulihkan lewat Folder';
            folderBtn.style.marginLeft = '8px';
            folderBtn.addEventListener('click', function() { hubConnect(); });
            banner.appendChild(folderBtn);
        }
        document.body.appendChild(banner);
    }

    async function cobaMuatUlangConfig(coba) {
        const s = document.createElement('script');
        s.src = '../images/config.js';
        s.onload = async function() {
            muatStockDariConfig();
            if (stock.length) {
                const b = document.querySelector('.config-warning');
                if (b) b.remove();
                updateDashboard();
                renderStock();
                updateUserTable();
                showNotification('config.js berhasil dimuat ulang — ' + stock.length + ' survey kembali!', 'success');
            } else if (coba < 2) {
                setTimeout(function() { cobaMuatUlangConfig(coba + 1); }, 500);
            } else {
                const pulih = await pulihkanStockDariFolder();
                if (!pulih) tampilkanBannerConfig();
            }
        };
        s.onerror = function() {
            if (coba < 2) {
                setTimeout(function() { cobaMuatUlangConfig(coba + 1); }, 500);
            } else {
                pulihkanStockDariFolder().then(function(pulih) {
                    if (!pulih) tampilkanBannerConfig();
                });
            }
        };
        document.head.appendChild(s);
    }

    if (!stock.length) cobaMuatUlangConfig(0);

    // ===== Livechat (admin) =====
    function getChat() { return loadJSON(CHAT_KEY, []); }

    function renderAdminChat() {
        const box = document.getElementById('admin-chat-box');
        if (!box) return;
        const msgs = getChat();
        box.innerHTML = msgs.map(function(m) {
            return '<div class="chat-msg ' + (m.from === 'admin' ? 'chat-admin' : 'chat-user') + '">' +
                   '<span class="chat-who">' + (m.from === 'admin' ? '🛡️ ' + escapeHtml(m.by || 'Admin') : '🎮 Pemain') + '</span>' +
                   '<div class="chat-text">' + escapeHtml(m.text) + '</div>' +
                   '<span class="chat-time">' + escapeHtml(m.time) + '</span></div>';
        }).join('') || '<p style="color:#666;">Belum ada pesan. Pesan pemain dari halaman survey akan muncul di sini.</p>';
        box.scrollTop = box.scrollHeight;
    }

    function markChatRead() {
        saveJSON(CHAT_KEY, getChat().map(m => m.from === 'user' ? { ...m, read: true } : m));
    }

    function updateChatBadge() {
        const btn = document.querySelector('.nav-btn[data-section="livechat"]');
        if (!btn || !session) return;
        const unread = getChat().filter(m => m.from === 'user' && !m.read).length;
        btn.textContent = unread ? '💬 Livechat (' + unread + ')' : '💬 Livechat';
    }

    document.getElementById('admin-chat-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const input = document.getElementById('admin-chat-input');
        const text = input.value.trim();
        if (!text) return;
        const msgs = getChat();
        msgs.push({ from: 'admin', by: session ? session.username : 'admin',
                    text: text, time: new Date().toLocaleTimeString('id-ID'), read: true });
        saveJSON(CHAT_KEY, msgs.slice(-200));
        markChatRead();
        addLog(session ? session.username : 'admin', 'Membalas pesan livechat');
        input.value = '';
        renderAdminChat();
        showNotification('Balasan terkirim!', 'success');
    });

    setInterval(updateChatBadge, 2000);

    // ===== Pengaturan Livechat =====
    const CHAT_SET_KEY = 'dt_chat_settings';

    function isiPengaturanChat() {
        const st = loadJSON(CHAT_SET_KEY, {});
        document.getElementById('cs-nama').value = st.csNama || '';
        document.getElementById('cs-sambutan').value = st.sambutan || '';
        document.getElementById('cs-aktif').checked = st.aktif !== false;
        document.getElementById('cs-offline').value = st.offline || '';
    }

    document.getElementById('chat-settings-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const st = {
            csNama: document.getElementById('cs-nama').value.trim() || 'Admin',
            sambutan: document.getElementById('cs-sambutan').value.trim(),
            aktif: document.getElementById('cs-aktif').checked,
            offline: document.getElementById('cs-offline').value.trim() || 'Livechat sedang tidak tersedia.'
        };
        saveJSON(CHAT_SET_KEY, st);
        addLog(session ? session.username : 'admin',
            'Mengubah pengaturan livechat (' + (st.aktif ? 'aktif' : 'nonaktif') + ')');
        showNotification('Pengaturan livechat disimpan & langsung berlaku di halaman survey!', 'success');
    });

    isiPengaturanChat();

    // ===== Log Aktivitas (admin) — log terpusat di server, dipisah per akun =====
    function isiFilterAkunLog() {
        const sel = document.getElementById('log-akun');
        if (!sel) return;
        const terpilih = sel.value || '';
        const daftarAkun = accounts.map(function(a) { return a.username; });
        // Tambahkan juga aktor yang muncul di log tapi akunnya sudah dihapus
        logServer.forEach(function(l) {
            if (l.actor && daftarAkun.indexOf(l.actor) === -1) daftarAkun.push(l.actor);
        });
        sel.innerHTML = '<option value="">Semua Akun</option>' +
            daftarAkun.map(function(u) {
                return '<option value="' + escapeHtml(u) + '"' +
                    (u === terpilih ? ' selected' : '') + '>' + escapeHtml(u) + '</option>';
            }).join('');
    }

    function renderLogs() {
        const body = document.getElementById('log-body');
        if (!body) return;
        const term = (document.getElementById('log-search').value || '').toLowerCase();
        const akun = document.getElementById('log-akun') ? document.getElementById('log-akun').value : '';
        const sumber = logServer.length ? logServer : loadJSON(LOGS_KEY, []);
        const kolom = sumber[0] && sumber[0].waktu !== undefined ? 'waktu' : 'time';
        const logs = sumber.filter(function(l) {
            if (akun && String(l.actor || '').toLowerCase() !== akun.toLowerCase()) return false;
            return !term || (String(l.actor || '') + ' ' + String(l.action || '')).toLowerCase().includes(term);
        });
        body.innerHTML = logs.map(function(l) {
            return '<tr><td>' + escapeHtml(l[kolom] || '') + '</td><td>' + escapeHtml(l.actor || '') +
                '</td><td>' + escapeHtml(l.action || '') + '</td></tr>';
        }).join('') || '<tr><td colspan="3" style="color:#666;">Belum ada log' + (akun ? ' untuk akun ini' : '') + '.</td></tr>';
    }

    function segarkanLog() {
        muatLogServer(function() { isiFilterAkunLog(); renderLogs(); });
    }

    document.getElementById('log-search').addEventListener('input', renderLogs);
    document.getElementById('log-akun').addEventListener('change', renderLogs);

    document.getElementById('log-clear').addEventListener('click', function() {
        if (!confirm('Hapus SEMUA log aktivitas (semua akun)?')) return;
        try { fetch('/api/log-hapus', { method: 'POST', headers: kepalaAdmin(), body: '{}' }); } catch (e) { /* offline */ }
        saveJSON(LOGS_KEY, []);
        logServer = [];
        addLog(session ? session.username : 'admin', 'Membersihkan log aktivitas');
        segarkanLog();
        showNotification('Log dibersihkan.', 'success');
    });

    muatLogServer(function() { isiFilterAkunLog(); renderLogs(); });

    // ===== Kelola Role & Akun =====
    function renderRoles() {
        const list = document.getElementById('roles-list');
        if (!list) return;
        list.innerHTML = '';

        // Ringkasan pengaturan role
        const ringkas = document.getElementById('roles-ringkas');
        if (ringkas) {
            ringkas.innerHTML =
                '<span class="ringkas-chip">🛡️ Role terdaftar: <b>' + roles.length + '</b></span>' +
                '<span class="ringkas-chip">👥 Akun admin: <b>' + accounts.length + '</b></span>' +
                '<span class="ringkas-chip">🔓 Super Admin: <b>aktif (tersembunyi)</b></span>';
        }
        // Super Admin tidak ditampilkan — terkunci & berakses penuh di belakang layar
        roles.filter(r => !r.locked).forEach(function(role) {
            const card = document.createElement('div');
            card.className = 'role-card';
            let html = '<h3>' + escapeHtml(role.name) + '</h3>';
            html += '<div class="role-perms">' + PERMS.map(function(p) {
                return '<label class="role-perm"><input type="checkbox" data-role="' +
                    escapeHtml(role.name) + '" data-perm="' + p + '"' +
                    (role.perms[p] ? ' checked' : '') + '> ' +
                    labelNav(p) + '</label>';
            }).join('') + '</div>';
            html += '<button type="button" class="role-delete" data-role="' +
                escapeHtml(role.name) + '">🗑️ Hapus Role</button>';
            card.innerHTML = html;
            list.appendChild(card);
        });
        renderAccounts();
    }

    function renderAccounts() {
        const list = document.getElementById('accounts-list');
        if (!list) return;
        // Akun Super Admin tersembunyi — hanya Super Admin sendiri yang bisa melihatnya
        const terlihat = accounts.filter(function(a) {
            const r = getRole(a.role);
            if (r && r.locked) return session && session.role === 'Super Admin';
            return true;
        });
        list.innerHTML = terlihat.map(function(a) {
            // Super Admin tidak bisa dihapus — tanpa tombol Hapus
            const roleA = getRole(a.role);
            const terkunci = roleA && roleA.locked;
            const tombol = terkunci ? '' :
                ' <button type="button" class="role-delete" data-account="' +
                escapeHtml(a.username) + '">Hapus</button>';
            return '<div class="account-item"><strong>' + escapeHtml(a.username) +
                '</strong> — role: ' + escapeHtml(a.role) +
                (session && a.username === session.username ? ' <span class="role-badge">(kamu)</span>' : '') +
                (terkunci ? ' <span class="role-badge">🔒 permanen</span>' : '') +
                tombol + '</div>';
        }).join('');
        // Pilihan role: hanya Admin, Layanan Pelanggan & role buatan admin (tanpa Super Admin)
        const sel = document.getElementById('account-role');
        sel.innerHTML = roles.filter(r => !r.locked)
            .map(r => '<option>' + escapeHtml(r.name) + '</option>').join('');
    }

    document.getElementById('roles-list').addEventListener('change', function(e) {
        const t = e.target;
        if (t.type !== 'checkbox') return;
        const role = roles.find(r => r.name === t.getAttribute('data-role'));
        if (!role || role.locked) return;
        role.perms[t.getAttribute('data-perm')] = t.checked;
        saveJSON(ROLES_KEY, roles);
        applyPermissions();
        addLog(session ? session.username : 'admin', 'Mengubah hak akses role "' + role.name + '": ' +
            labelNav(t.getAttribute('data-perm')) + ' = ' + (t.checked ? 'aktif' : 'nonaktif'));
    });

    document.getElementById('roles-list').addEventListener('click', function(e) {
        if (!e.target.classList.contains('role-delete')) return;
        if (e.target.getAttribute('data-account')) {
            const uname = e.target.getAttribute('data-account');
            if (session && uname === session.username) {
                showNotification('Tidak bisa menghapus akun yang sedang dipakai!', 'error');
                return;
            }
            if (uname.toLowerCase() === 'superadmin' ||
                (getRole((accounts.find(function(a) { return a.username === uname; }) || {}).role) || {}).locked) {
                showNotification('Akun Super Admin tidak bisa dihapus!', 'error');
                return;
            }
            if (!confirm('Hapus akun "' + uname + '"?')) return;
            accounts = accounts.filter(a => a.username !== uname);
            kirimAdminAkunHapus(uname);   // ikut hapus di berkas
            saveJSON(ACCOUNTS_KEY, accounts);
            addLog(session ? session.username : 'admin', 'Menghapus akun admin "' + uname + '"');
            renderAccounts();
            showNotification('Akun dihapus.', 'success');
            return;
        }
        const rname = e.target.getAttribute('data-role');
        const dipakai = accounts.filter(a => a.role === rname).length;
        if (dipakai) {
            showNotification('Role masih dipakai ' + dipakai + ' akun. Hapus/ubah akunnya dulu!', 'error');
            return;
        }
        if (!confirm('Hapus role "' + rname + '"?')) return;
        roles = roles.filter(r => r.name !== rname);
        saveJSON(ROLES_KEY, roles);
        addLog(session ? session.username : 'admin', 'Menghapus role "' + rname + '"');
        renderRoles();
        showNotification('Role dihapus.', 'success');
    });

    document.getElementById('role-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const input = document.getElementById('role-name');
        const name = input.value.trim();
        if (!name) return;
        if (roles.some(r => r.name.toLowerCase() === name.toLowerCase())) {
            showNotification('Role dengan nama itu sudah ada!', 'error');
            return;
        }
        const perms = {};
        PERMS.forEach(p => perms[p] = false);
        roles.push({ name: name, perms: perms });
        saveJSON(ROLES_KEY, roles);
        addLog(session ? session.username : 'admin', 'Menambah role baru "' + name + '"');
        input.value = '';
        renderRoles();
        showNotification('Role "' + name + '" dibuat — atur hak aksesnya dengan centang.', 'success');
    });

    document.getElementById('account-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const uname = document.getElementById('account-username').value.trim();
        const pass = document.getElementById('account-password').value;
        const role = document.getElementById('account-role').value;
        if (!uname || !pass) {
            showNotification('Nama pengguna & kata sandi wajib diisi!', 'error');
            return;
        }
        if (accounts.some(a => a.username.toLowerCase() === uname.toLowerCase())) {
            showNotification('Nama pengguna sudah dipakai!', 'error');
            return;
        }
        accounts.push({ username: uname, password: pass, role: role });
        kirimAdminAkunSimpan('', { username: uname, password: pass, role: role });   // ikut ke berkas
        saveJSON(ACCOUNTS_KEY, accounts);
        addLog(session ? session.username : 'admin', 'Menambah akun admin "' + uname + '" (role: ' + role + ')');
        document.getElementById('account-username').value = '';
        document.getElementById('account-password').value = '';
        renderAccounts();
        showNotification('Akun "' + uname + '" dibuat!', 'success');
    });

    // ===== Sub menu Gelar & Penyelesaian =====
    const TIERS_ADMIN = [
        { name: 'Panelis Pemula',   emoji: '🌱', bonus: 10, soal: 17, success: 70, bintang: 1 },
        { name: 'Panelis Aktif', emoji: '🧭', bonus: 15, soal: 24, success: 60, bintang: 2 },
        { name: 'Panelis Andal',  emoji: '⚔️', bonus: 20, soal: 18, success: 50, bintang: 3 },
        { name: 'Panelis Senior',       emoji: '🛡️', bonus: 25, soal: 25, success: 40, bintang: 4 },
        { name: 'Panelis Elite',    emoji: '👑', bonus: 35, soal: 25, success: 30, bintang: 5 },
    ];
    const GELAR_KEY = 'dt_gelar_overrides';

    (function muatSetelanGelar() {
        try {
            const ov = JSON.parse(localStorage.getItem(GELAR_KEY) || '{}');
            TIERS_ADMIN.forEach(function(t) {
                const o = ov[t.name];
                if (!o) return;
                if (o.bonus > 0) t.bonus = o.bonus;
                if (o.soal > 0) t.soal = o.soal;
                if (o.success > 0) t.success = o.success;
            });
        } catch (e) { /* abaikan */ }
    })();

    function simpanSetelanGelar() {
        const ov = {};
        TIERS_ADMIN.forEach(function(t) {
            ov[t.name] = { bonus: t.bonus, soal: t.soal, success: t.success };
        });
        saveJSON(GELAR_KEY, ov);
    }

    function rataPoinSurveyAktif() {
        const aktif = stock.filter(x => x.enabled);
        if (!aktif.length) return 0;
        return aktif.reduce((s, x) => s + (x.points || 0), 0) / aktif.length;
    }

    // ===== Urutan survey per tingkatan (slot bisa dikosongkan & diisi manual) =====
    const URUTAN_KEY = 'dt_panelis_urutan';
    const POIN_KEY = 'dt_panelis_poin';   // { namaTingkatan: totalPoinGambar }

    function muatPoinTingkatan() {
        const data = loadJSON(POIN_KEY, {});
        return (data && typeof data === 'object') ? data : {};
    }

    function getTotalPoin(tier) {
        const data = muatPoinTingkatan();
        return parseInt(data[tier.name], 10) || 0;
    }

    function simpanTotalPoin(tier, nilai) {
        const data = muatPoinTingkatan();
        if (nilai > 0) data[tier.name] = nilai; else delete data[tier.name];
        saveJSON(POIN_KEY, data);
    }

    // Nilai poin per gambar yang tampil: total dibagi rata lalu dibulatkan rapi
    function poinPerGambar(tier, total, posisi) {
        const faktor = [1.15, 0.9, 1.05, 0.95, 1.1, 1.0];
        const dasar = total / Math.max(1, tier.soal);
        let v = dasar * faktor[posisi % faktor.length];
        if (v >= 1000) v = Math.round(v / 100) * 100;
        else if (v >= 100) v = Math.round(v / 10) * 10;
        else if (v >= 20) v = Math.round(v / 5) * 5;
        else v = Math.max(1, Math.round(v));
        return Math.max(1, Math.round(v));
    }
    let slotPilih = -1;

    function getUrutan(tier) {
        const data = loadJSON(URUTAN_KEY, {});
        let seq = Array.isArray(data[tier.name]) ? data[tier.name].slice() : null;
        if (!seq) {
            // Urutan awal otomatis (dari stok, bergilir) — admin bebas mengubahnya
            seq = [];
            for (let i = 0; i < tier.soal; i++) {
                seq.push(stock.length ? stock[i % stock.length].file : null);
            }
        }
        while (seq.length < tier.soal) seq.push(null);
        if (seq.length > tier.soal) seq.length = tier.soal;
        return seq;
    }

    function simpanUrutan(tier, seq) {
        // Susunan tingkatan juga dikirim ke server — berlaku untuk semua user
        try {
            fetch('/api/urutan-tingkatan', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ tier: tier.name, seq: seq })
            });
        } catch (e) { /* offline */ }
        const data = loadJSON(URUTAN_KEY, {});
        data[tier.name] = seq;
        saveJSON(URUTAN_KEY, data);
    }

    function renderGelarPanel(idx) {
        const tier = TIERS_ADMIN[idx];
        const container = document.getElementById('gelar-panels');
        document.getElementById('gelar-aktif-nama').textContent = tier.emoji + ' ' + tier.name;
        const rata = Math.round(rataPoinSurveyAktif());
        const estimasi = Math.round(tier.soal * rata * (1 + tier.bonus / 100));

        // ===== Urutan survey milik tingkatan ini =====
        // Slot kosong TIDAK diisi otomatis — admin mengisinya manual.
        const seq = getUrutan(tier);
        const terisi = seq.filter(f => f && stock.some(x => x.file === f)).length;
        // Total poin NYATA terisi di slot tingkatan ini
        let totalNyata = 0;
        seq.forEach(function(f) {
            const it = f ? stock.find(x => x.file === f) : null;
            if (it) totalNyata += (it.points || 0);
        });
        const rataNyata = terisi ? Math.round(totalNyata / terisi) : 0;
        let kartuHtml = '';
        if (!stock.length) {
            kartuHtml = '<p style="color:#c0392b;font-weight:600;">⚠️ Belum ada survey. ' +
                'Upload gambar lewat sub tab "📋 Daftar Survey" dulu.</p>';
        } else {
            seq.forEach(function(file, i) {
                const item = file ? (stock.find(x => x.file === file) || null) : null;
                if (slotPilih === i) {
                    kartuHtml +=
                        '<div class="mini-card kosong"><span class="mini-no">#' + (i + 1) + '</span>' +
                          '<select class="g-slot-select" data-slot="' + i + '">' +
                            '<option value="">— Kosongkan slot —</option>' +
                            stock.map(function(x) {
                                return '<option value="' + escapeHtml(x.file) + '"' +
                                    (x.file === file ? ' selected' : '') + '>' +
                                    escapeHtml(x.label) + ' (' + (x.points || 0) + ' poin)</option>';
                            }).join('') +
                          '</select>' +
                          '<p class="mini-hint">Pilih survey untuk slot #' + (i + 1) + '</p>' +
                        '</div>';
                } else if (!item) {
                    kartuHtml +=
                        '<div class="mini-card kosong"><span class="mini-no">#' + (i + 1) + '</span>' +
                          '<div class="mini-kosong-tanda">Kosong</div>' +
                          '<button type="button" class="mini-isi" data-slot="' + i + '">＋ Isi Survey</button>' +
                        '</div>';
                } else {
                    const idx2 = stock.indexOf(item);
                    kartuHtml +=
                        '<div class="mini-card' + (item.enabled ? ' aktif' : '') + '">' +
                          '<span class="mini-no">#' + (i + 1) + '</span>' +
                          '<div class="foto-wrap">' +
                            '<img src="' + srcGambar(item.file) + '" alt="' + escapeHtml(item.label) + '">' +
                            '<div class="img-badge"><span class="bs">✦</span><span class="bv">' + fmtPoin(item.points || 0) + '</span></div>' +
                          '</div>' +
                          '<input class="g-task-label" data-idx="' + idx2 + '" value="' +
                            escapeHtml(item.label) + '">' +
                          '<input type="number" class="g-task-points" data-idx="' + idx2 + '" min="0" value="' +
                            (item.points || 0) + '">' +
                          '<label class="mini-aktif"><input type="checkbox" class="g-task-enabled" data-idx="' +
                            idx2 + '"' + (item.enabled ? ' checked' : '') + '> Aktif</label>' +
                          '<div class="mini-aksi">' +
                            '<button type="button" class="mini-isi" data-slot="' + i + '">🔄 Ganti</button>' +
                            '<button type="button" class="mini-hapus" data-slot="' + i + '">🗑️ Kosongkan</button>' +
                          '</div>' +
                        '</div>';
                }
            });
        }

        container.innerHTML =
            '<div class="gelar-panel">' +
              '<div class="gelar-head"><span class="gelar-emoji">' + tier.emoji + '</span>' +
              '<div><h3>' + tier.name + '</h3>' +
              '<span class="gelar-bintang">' + '★'.repeat(tier.bintang) + '☆'.repeat(5 - tier.bintang) + '</span></div></div>' +
              '<div class="gelar-stats">' +
                '<div class="gelar-stat"><label>Bonus poin (%)</label>' +
                  '<input type="number" min="0" max="200" data-field="bonus" value="' + tier.bonus + '"></div>' +
                '<div class="gelar-stat"><label>Jumlah penyelesaian</label>' +
                  '<input type="number" min="1" max="999" data-field="soal" value="' + tier.soal + '"></div>' +
                '<div class="gelar-stat"><label>Tingkat keberhasilan (%)</label>' +
                  '<input type="number" min="1" max="100" data-field="success" value="' + tier.success + '"></div>' +
                '<div class="gelar-stat"><label>🎯 Total poin gambar (opsional)</label>' +
                  '<input type="number" min="0" max="999999" data-field="total_poin" value="' +
                    getTotalPoin(tier) + '" placeholder="Kosong = nilai asli survey">' +
                  '<button type="button" class="tier-terapkan-btn" title="Isi otomatis SEMUA slot dengan survey bernilai mendekati total ÷ penyelesaian">⚡ Terapkan</button></div>' +
              '</div>' +
              '<div class="gelar-estimasi">📊 Pemain memilih tingkatan ini harus menyelesaikan <strong>' +
                tier.soal + ' penyelesaian</strong>. Perkiraan poin per misi (semua berhasil, rata-rata survey aktif ' +
                rata + ' poin): <strong>' + estimasi + ' poin</strong>' +
                '<div style="font-size:12px;color:#999;margin-top:4px;">Angka ini hanya perkiraan — poin tetap dikelola manual lewat kode top-up.</div></div>' +
              (getTotalPoin(tier) > 0 ?
                '<div class="gelar-estimasi" style="border-color:#2e8b57;">🎯 Total poin gambar: <strong>' +
                  getTotalPoin(tier).toLocaleString('id-ID') + '</strong> — gambar yang muncul otomatis menampilkan nilai ≈ <strong>' +
                  poinPerGambar(tier, getTotalPoin(tier), 0).toLocaleString('id-ID') + ' poin</strong> per gambar (' +
                  tier.soal + ' penyelesaian, bervariasi dekat angka itu).</div>' : '') +
              '<h4 style="margin:20px 0 10px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">🖼️ Urutan survey misi ini (' + terisi + '/' + tier.soal + ' terisi)' +
                '<span class="u-total-nyata">💰 Total poin nyata terisi: <b>' + fmtPoin(totalNyata) + '</b>' +
                (terisi ? ' • rata-rata ≈ ' + fmtPoin(rataNyata) + ' poin/gambar' : '') +
                (getTotalPoin(tier) > 0 ? ' • target: ' + fmtPoin(getTotalPoin(tier)) : '') + '</span></h4>' +
              '<p class="section-note" style="margin-bottom:10px;">Slot kosong TIDAK diisi otomatis — tekan "Isi Survey" untuk memilih sendiri. Urutan inilah yang dipakai misi.</p>' +
              '<div class="gelar-grid">' + kartuHtml + '</div>' +
              '<div class="gelar-simpan-row">' +
                '<button type="button" class="gelar-simpan-btn" data-idx="' + idx + '">💾 Simpan Tingkatan Ini</button>' +
                '<span class="gelar-simpan-info">Susun dulu gambar, label &amp; nilai poin — lalu tekan Simpan untuk menguncinya.</span>' +
              '</div>' +
            '</div>';
    }

    // Aksi slot di deretan tingkatan: kosongkan / buka pemilih survey / SIMPAN
    document.getElementById('gelar-panels').addEventListener('click', function(e) {
        const t = e.target;
        if (!t.classList) return;

        // 💾 Tombol Simpan per tingkatan: kunci susunan + tulis config.js SEKARANG
        if (t.classList.contains('gelar-simpan-btn')) {
            const panel = t.closest('.gelar-panel');
            const nama = panel.querySelector('.gelar-head h3').textContent;
            const tier = TIERS_ADMIN.find(x => x.name === nama);
            if (!tier) return;
            simpanUrutan(tier, getUrutan(tier)); // kunci urutan slot
            simpanSetelanGelar();                // bonus, penyelesaian, keberhasilan, total poin
            saveOverrides();                     // label & nilai poin yang diedit
            // 💾 Simpan = tingkatan ini AKTIF untuk semua user (via server)
            try {
                const flagTier = loadJSON('dt_tier_aktif', {});
                flagTier[tier.name] = true;
                saveJSON('dt_tier_aktif', flagTier);
                fetch('/api/tier-aktif', {
                    method: 'POST',
                    headers: kepalaAdmin(),
                    body: JSON.stringify({ tier: tier.name })
                });
                addLog(session ? session.username : 'admin',
                    '✅ Tingkatan "' + tier.name + '" AKTIF untuk semua user (berlaku otomatis)');
            } catch (e5) { /* offline */ }
            clearTimeout(timerConfig);
            const btn = t;
            btn.disabled = true;
            btn.textContent = '⏳ Menyimpan...';
            hubSimpanConfig().then(function(ok) {
                btn.disabled = false;
                if (ok) {
                    btn.textContent = '✅ Tersimpan!';
                    showNotification('✅ Tingkatan "' + tier.name + '" tersimpan — susunan gambar & nilai poin dikunci.', 'success');
                    addLog(session ? session.username : 'admin',
                        'Menyimpan tingkatan ' + tier.name + ' (config.js ditulis ke server)');
                    setTimeout(function() {
                        btn.textContent = '💾 Simpan Tingkatan Ini';
                        renderGelarPanel(TIERS_ADMIN.indexOf(tier));
                    }, 1200);
                } else {
                    btn.textContent = '💾 Simpan Tingkatan Ini';
                    showNotification('⚠️ Tersimpan di perangkat ini. Hubungkan folder gambar untuk menulis config.js ke server.', 'info');
                    addLog(session ? session.username : 'admin', 'Menyimpan tingkatan ' + tier.name + ' (lokal saja — folder belum terhubung)');
                }
            });
            return;
        }

        // ⚡ Terapkan (tingkatan): isi otomatis SEMUA slot urutan tingkatan
        if (t.classList.contains('tier-terapkan-btn')) {
            const panel = t.closest('.gelar-panel');
            const nama = panel.querySelector('.gelar-head h3').textContent;
            const tier = TIERS_ADMIN.find(x => x.name === nama);
            if (!tier) return;
            const total = parseInt(panel.querySelector('input[data-field="total_poin"]').value, 10) || 0;
            if (total <= 0) {
                showNotification('Isi dulu kolom "Total poin gambar" dengan angka lebih dari 0.', 'error');
                return;
            }
            const aktif = stock.filter(x => x.enabled);
            const pool = aktif.length ? aktif : stock;
            if (!pool.length) { showNotification('Belum ada survey di Daftar Survey.', 'error'); return; }
            const terpakai = {};
            const seqBaru = [];
            for (let i = 0; i < tier.soal; i++) {
                const target = poinPerGambar(tier, total, i);
                const sisa = pool.filter(x => !terpakai[x.file]);
                const cari = sisa.length ? sisa : pool;   // stok habis? boleh pakai ulang
                let terbaik = null, selisih = Infinity;
                cari.forEach(function(x) {
                    const d = Math.abs((x.points || 0) - target);
                    if (d < selisih) { selisih = d; terbaik = x; }
                });
                if (!terbaik) break;
                terpakai[terbaik.file] = true;
                seqBaru.push(terbaik.file);
            }
            simpanUrutan(tier, seqBaru);
            simpanTotalPoin(tier, total);
            const rata = Math.round(total / Math.max(1, tier.soal));
            addLog(session ? session.username : 'admin',
                '⚡ Terapkan total poin ' + fmtPoin(total) + ' untuk tingkatan ' + tier.name + ' — ' +
                seqBaru.length + ' slot terisi otomatis (≈ ' + fmtPoin(rata) + ' poin/gambar)');
            showNotification('⚡ ' + seqBaru.length + ' slot tingkatan "' + tier.name + '" terisi otomatis dengan survey bernilai mendekati ' +
                fmtPoin(rata) + ' poin per gambar.', 'success');
            renderGelarPanel(TIERS_ADMIN.indexOf(tier));
            return;
        }

        if (!t.classList.contains('mini-hapus') && !t.classList.contains('mini-isi')) return;
        const slot = parseInt(t.getAttribute('data-slot'), 10);
        if (isNaN(slot)) return;
        const panel = t.closest('.gelar-panel');
        const nama = panel.querySelector('.gelar-head h3').textContent;
        const tier = TIERS_ADMIN.find(x => x.name === nama);
        if (!tier) return;
        const seq = getUrutan(tier);
        if (t.classList.contains('mini-hapus')) {
            // Kosongkan slot — TIDAK diisi otomatis, stok survey tetap utuh
            seq[slot] = null;
            simpanUrutan(tier, seq);
            addLog(session ? session.username : 'admin',
                'Mengosongkan slot #' + (slot + 1) + ' di tingkatan ' + tier.name);
        } else {
            // Buka pemilih survey untuk slot ini
            slotPilih = (slotPilih === slot) ? -1 : slot;
        }
        renderGelarPanel(TIERS_ADMIN.indexOf(tier));
    });

    // Pilihan survey untuk mengisi slot
    document.getElementById('gelar-panels').addEventListener('change', function(e) {
        const t = e.target;
        if (!t.classList || !t.classList.contains('g-slot-select')) return;
        const slot = parseInt(t.getAttribute('data-slot'), 10);
        if (isNaN(slot)) return;
        const panel = t.closest('.gelar-panel');
        const nama = panel.querySelector('.gelar-head h3').textContent;
        const tier = TIERS_ADMIN.find(x => x.name === nama);
        if (!tier) return;
        const seq = getUrutan(tier);
        seq[slot] = t.value || null;
        slotPilih = -1;
        simpanUrutan(tier, seq);
        addLog(session ? session.username : 'admin',
            'Mengisi slot #' + (slot + 1) + ' tingkatan ' + tier.name + ' dengan survey' +
            (t.value ? ' "' + (stock.find(x => x.file === t.value) || {}).label + '"' : ' (kosong)'));
        renderGelarPanel(TIERS_ADMIN.indexOf(tier));
    });

    // Ubah jumlah penyelesaian -> deretan gambar ikut menyesuaikan
    document.getElementById('gelar-panels').addEventListener('change', function(e) {
        const t = e.target;
        // Centang "Aktif" langsung dari deretan gambar gelar
        if (t.classList && t.classList.contains('g-task-enabled')) {
            const idx = parseInt(t.getAttribute('data-idx'), 10);
            if (isNaN(idx) || !stock[idx]) return;
            stock[idx].enabled = t.checked;
            saveOverrides();
            jadwalkanSimpanConfig();
            addLog(session ? session.username : 'admin',
                (t.checked ? 'Mengaktifkan' : 'Menonaktifkan') + ' survey "' + stock[idx].label + '" (dari panel gelar)');
            renderGelarPanel(TIERS_ADMIN.findIndex(x => x.name ===
                t.closest('.gelar-panel').querySelector('.gelar-head h3').textContent));
            return;
        }
        if (t.getAttribute && t.getAttribute('data-field') === 'soal') {
            const panel = t.closest('.gelar-panel');
            if (!panel) return;
            const nama = panel.querySelector('.gelar-head h3').textContent;
            const idx = TIERS_ADMIN.findIndex(x => x.name === nama);
            if (idx >= 0) renderGelarPanel(idx);
        }
    });

    document.getElementById('task-subtabs').addEventListener('click', function(e) {
        const btn = e.target.closest('.subtab');
        if (!btn) return;
        document.querySelectorAll('#task-subtabs .subtab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const sub = btn.getAttribute('data-sub');
        document.getElementById('sub-survey').classList.toggle('hidden', sub !== 'survey');
        document.getElementById('sub-gelar').classList.toggle('hidden', !sub.startsWith('g'));
        document.getElementById('sub-user').classList.toggle('hidden', sub !== 'user');
        if (sub === 'user') {
            renderUserPanel();
            segarkanDariServer(renderUserPanel);   // tarik daftar terpusat lalu segarkan
        }
        else if (sub !== 'survey') renderGelarPanel(parseInt(sub.slice(1), 10));
    });

    // ===== Kelola Survey per User Terdaftar =====
    const USER_URUTAN_KEY = 'dt_user_urutan';   // { username: { tier, seq, total } }
    let userPilih = '';
    let userSlotPilih = -1;

    function daftarPemainTerdaftar() {
        // Pastikan akun demo tersedia (jika browser ini belum pernah membuka
        // halaman login survey) supaya tabel Manajemen User tidak kosong.
        try {
            if (!localStorage.getItem('dt_pemain_akun')) {
                localStorage.setItem('dt_pemain_akun', JSON.stringify([
                    { username: 'pemain-demo', password: 'demo123', nama: 'Pemain Demo', demo: true }
                ]));
            }
        } catch (e) { /* abaikan */ }
        const a = loadJSON('dt_pemain_akun', []);
        // Semua akun yang terdaftar ditampilkan di panel demo — termasuk
        // akun demo (pemain-demo). DATA tetap terpisah per-user.
        return Array.isArray(a) ? a : [];
    }

    // ===== Sinkronisasi terpusat: akun dari perangkat mana pun ikut muncul =====
    function segarkanDariServer(selesai) {
        fetch('/api/data', { headers: kepalaAdmin() })
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (!d || !Array.isArray(d.akun)) { if (selesai) selesai(false); return; }
                // Daftar nisan: akun yang sudah dihapus admin tidak boleh hidup kembali
                const dihapus = (d.dihapus || []).map(function(x) { return String(x).toLowerCase(); });
                // Gabungkan akun: yang belum ada di lokal ditambahkan —
                // KECUALI yang tercatat dihapus
                const lokal = loadJSON('dt_pemain_akun', []).filter(function(a) {
                    return dihapus.indexOf(String(a.username).toLowerCase()) === -1;
                });
                const peta = {};
                lokal.forEach(a => peta[String(a.username).toLowerCase()] = a);
                d.akun.forEach(a => {
                    const k = String(a.username).toLowerCase();
                    if (!peta[k] && dihapus.indexOf(k) === -1) { peta[k] = a; lokal.push(a); }
                });
                saveJSON('dt_pemain_akun', lokal);

                // Sinkronisasi DUA ARAH: akun lokal yang belum ada di server
                // (didaftar sebelum pembaruan) otomatis dikirim ke server —
                // KECUALI yang tercatat dihapus.
                const petaS = {};
                d.akun.forEach(a => petaS[String(a.username).toLowerCase()] = true);
                lokal.forEach(a => {
                    const kA = String(a.username).toLowerCase();
                    if (petaS[kA] || dihapus.indexOf(kA) !== -1) return;
                    try {
                        fetch('/api/akun-daftar', {
                            method: 'POST',
                            headers: kepalaAdmin(),
                            body: JSON.stringify({
                                username: a.username, password: a.password,
                                nama: a.nama || a.username, demo: a.demo === true,
                                sinkron: true   // kiriman sinkronisasi ≠ pendaftaran disengaja
                            })
                        });
                    } catch (e2) { /* offline */ }
                });

                // Gabungkan penugasan survey: data server menang bila ada
                const urL = loadJSON('dt_user_urutan', {});
                const urS = d.urutan || {};
                Object.keys(urS).forEach(k => { urL[k] = urS[k]; });
                saveJSON('dt_user_urutan', urL);
                // Simpan SALDO server (untuk kolom Saldo Poin di Manajemen User)
                saveJSON('dt_server_saldo', d.saldo || {});
                saveJSON('dt_server_tarik', d.tarik || {});
                // Simpan RIWAYAT & PROGRES MISI server (hasil nyata per user)
                saveJSON('dt_server_riwayat', d.riwayat || {});
                saveJSON('dt_server_misi', d.misi || {});
                // Simpan REGISTRI KODE (untuk statistik poin ditukarkan)
                saveJSON('dt_server_kode', d.kode || {});
                saveJSON('dt_server_kode_terpakai', d.kodeTerpakai || {});
                // Gabungkan TIER AKTIF & SUSUNAN TINGKATAN dari server
                saveJSON('dt_tier_aktif', d.tier_aktif || {});
                const urT = loadJSON('dt_panelis_urutan', {});
                const urS2 = d.urutan_tingkatan || {};
                Object.keys(urS2).forEach(k => { urT[k] = urS2[k]; });
                saveJSON('dt_panelis_urutan', urT);
                // Sinkron DUA ARAH: susunan lokal yang belum ada di server dikirim
                Object.keys(urT).forEach(function(k) {
                    if (urS2[k]) return;
                    const seqL = urT[k];
                    if (Array.isArray(seqL) && seqL.some(x => x)) {
                        try {
                            fetch('/api/urutan-tingkatan', {
                                method: 'POST',
                                headers: kepalaAdmin(),
                                body: JSON.stringify({ tier: k, seq: seqL })
                            });
                        } catch (e2) { /* offline */ }
                    }
                });
                if (selesai) selesai(true);
            })
            .catch(function() { if (selesai) selesai(false); });
    }

    function kirimUserUrutanServer(username, asg) {
        try {
            fetch('/api/user-urutan', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ username: username, asg: asg })
            });
        } catch (e) { /* offline — data tetap tersimpan lokal */ }
    }

    function kirimAkunHapusServer(username) {
        try {
            fetch('/api/akun-hapus', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ username: username })
            });
        } catch (e) { /* offline */ }
    }

    function getUserAssign(username) {
        const data = loadJSON(USER_URUTAN_KEY, {});
        return (data && data[username]) || null;
    }

    function simpanUserAssign(username, asg) {
        const data = loadJSON(USER_URUTAN_KEY, {});
        if (asg) data[username] = asg; else delete data[username];
        saveJSON(USER_URUTAN_KEY, data);
        kirimUserUrutanServer(username, asg);   // sinkron ke server (terpusat)
    }

    function renderUserPanel() {
        const box = document.getElementById('sub-user');
        const pemain = daftarPemainTerdaftar();
        if (!pemain.length) {
            box.innerHTML = '<p class="section-note">⚠️ Belum ada user terdaftar. User mendaftar otomatis saat login di halaman survey (akun demo: pemain-demo).</p>';
            return;
        }
        if (!userPilih || !pemain.some(p => p.username === userPilih)) userPilih = pemain[0].username;
        const asg = getUserAssign(userPilih) || {};
        const luncur = asg.luncur === true;
        const tierNama = asg.tier || TIERS_ADMIN[0].name;
        const tier = TIERS_ADMIN.find(t => t.name === tierNama) || TIERS_ADMIN[0];
        const seq = Array.isArray(asg.seq) ? asg.seq.slice(0, tier.soal) : [];
        while (seq.length < tier.soal) seq.push(null);
        const total = parseInt(asg.total, 10) || 0;
        const terisi = seq.filter(f => f && stock.some(x => x.file === f)).length;
        // Total poin NYATA: penjumlahan nilai semua gambar yang terisi di slot
        let totalNyata = 0;
        seq.forEach(function(f) {
            const it = f ? stock.find(x => x.file === f) : null;
            if (it) totalNyata += (it.points || 0);
        });
        const rataNyata = terisi ? Math.round(totalNyata / terisi) : 0;

        let kartuHtml = '';
        if (!stock.length) {
            kartuHtml = '<p style="color:#c0392b;font-weight:600;">⚠️ Belum ada survey. Isi dulu di sub tab "📋 Daftar Survey".</p>';
        } else {
            seq.forEach(function(file, i) {
                const item = file ? (stock.find(x => x.file === file) || null) : null;
                // Daftar pilihan TIDAK menyertakan gambar yang sudah diterapkan
                // di slot lain — mencegah survey ganda dalam satu urutan.
                const terpakaiLain = {};
                seq.forEach(function(f, j) { if (j !== i && f) terpakaiLain[f] = true; });
                let pilihan = stock.filter(x => !terpakaiLain[x.file]);
                if (!pilihan.length) pilihan = stock;   // cadangan: stok habis
                const opsiHtml = pilihan.map(function(x) {
                    const tanda = terpakaiLain[x.file] ? ' • sudah diterapkan' : '';
                    return '<option value="' + escapeHtml(x.file) + '"' +
                        (x.file === file ? ' selected' : '') + '>' +
                        escapeHtml(x.label) + ' (' + fmtPoin(x.points || 0) + ' poin)' + tanda + '</option>';
                }).join('');

                if (item) {
                    if (userSlotPilih === i) {
                        // Mode GANTI: tampilkan pemilih pengganti slot ini
                        kartuHtml += '<div class="mini-card kosong"><span class="mini-no">#' + (i + 1) + '</span>' +
                            '<select class="u-slot-select" data-slot="' + i + '">' +
                              '<option value="">— Kosongkan slot —</option>' + opsiHtml +
                            '</select>' +
                            '<p class="mini-hint">Pilih pengganti slot #' + (i + 1) + ' — gambar yang sudah diterapkan tidak muncul</p>' +
                            '</div>';
                    } else {
                        kartuHtml += '<div class="mini-card' + (item.enabled ? ' aktif' : '') + '">' +
                            '<span class="mini-no">#' + (i + 1) + '</span>' +
                            '<div class="foto-wrap"><img src="' + srcGambar(item.file) + '" alt="' + escapeHtml(item.label) + '">' +
                            '<div class="img-badge"><span class="bs">✦</span><span class="bv">' + fmtPoin(item.points || 0) + '</span></div></div>' +
                            '<div class="mini-aksi">' +
                              '<button type="button" class="u-ganti" data-slot="' + i + '">🔄 Ganti</button>' +
                              '<button type="button" class="u-hapus" data-slot="' + i + '">🗑️ Kosongkan</button>' +
                            '</div></div>';
                    }
                } else {
                    const opsi = (userSlotPilih === i) ?
                        '<select class="u-slot-select" data-slot="' + i + '">' +
                          '<option value="">— Kosongkan slot —</option>' + opsiHtml +
                        '</select>' : '';
                    kartuHtml += '<div class="mini-card kosong"><span class="mini-no">#' + (i + 1) + '</span>' +
                        '<div class="mini-kosong-tanda">Kosong</div>' +
                        (opsi || '<button type="button" class="u-isi" data-slot="' + i + '">＋ Isi Survey</button>') +
                        '</div>';
                }
            });
        }

        box.innerHTML =
            '<div class="gelar-panel">' +
              '<div class="gelar-head"><span class="gelar-emoji">👤</span>' +
              '<div><h3>Survey untuk ' + escapeHtml(userPilih) + '</h3>' +
              '<span class="gelar-bintang">Khusus user terpilih — menimpa urutan tingkatan</span></div>' +
              '<div class="u-luncur-box">' +
                (luncur ?
                  '<span class="u-chip aktif">🟢 AKTIF — SURVEY DILUNCURKAN</span>' +
                  '<button type="button" class="u-batal-btn" title="Menonaktifkan akses survey user ini">⏸️ Tarik</button>' :
                  '<span class="u-chip tunggu">⚪ BELUM DILUNCURKAN</span>' +
                  '<button type="button" class="u-luncur-btn" title="Mengaktifkan akses survey user ini">🚀 Luncurkan</button>') +
              '</div></div>' +
              '<div class="gelar-stats">' +
                '<div class="gelar-stat"><label>User terdaftar</label>' +
                  '<select id="u-pilih-user">' + pemain.map(function(p) {
                      const l = getUserAssign(p.username);
                      const tanda = (l && l.luncur === true) ? '🟢 ' : '⚪ ';
                      const demo = p.demo ? ' [akun demo]' : '';
                      return '<option value="' + escapeHtml(p.username) + '"' +
                          (p.username === userPilih ? ' selected' : '') + '>' +
                          tanda + escapeHtml((p.nama || p.username) + ' (@' + p.username + ')' + demo) + '</option>';
                  }).join('') + '</select></div>' +
                '<div class="gelar-stat"><label>Tingkatan (jumlah slot)</label>' +
                  '<select id="u-pilih-tier">' + TIERS_ADMIN.map(function(t) {
                      return '<option value="' + escapeHtml(t.name) + '"' + (t.name === tierNama ? ' selected' : '') + '>' +
                          t.emoji + ' ' + escapeHtml(t.name) + ' (' + t.soal + ')</option>';
                  }).join('') + '</select></div>' +
                '<div class="gelar-stat"><label>🎯 Total poin gambar user (opsional)</label>' +
                  '<input type="number" id="u-total" min="0" max="999999" value="' + total + '" placeholder="Kosong = ikut tingkatan">' +
                  '<button type="button" class="u-terapkan-btn" title="Isi otomatis SEMUA slot dengan survey bernilai mendekati total ÷ penyelesaian">⚡ Terapkan</button></div>' +
              '</div>' +
              (total > 0 ? '<div class="gelar-estimasi" style="border-color:#2e8b57;">🎯 Gambar untuk user ini menampilkan nilai ≈ <strong>' +
                  poinPerGambar(tier, total, 0).toLocaleString('id-ID') + '</strong> poin — dipilih otomatis dari survey bernilai terdekat.</div>' : '') +
              '<h4 style="margin:20px 0 10px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">🖼️ Urutan survey khusus user (' + terisi + '/' + tier.soal + ' terisi)' +
                '<span class="u-total-nyata">💰 Total poin nyata terisi: <b>' + fmtPoin(totalNyata) + '</b>' +
                (terisi ? ' • rata-rata ≈ ' + fmtPoin(rataNyata) + ' poin/gambar' : '') +
                (total > 0 ? ' • target: ' + fmtPoin(total) : '') + '</span></h4>' +
              '<p class="section-note" style="margin-bottom:10px;">Kosongkan semua slot = user mengikuti urutan tingkatannya.</p>' +
              '<div class="gelar-grid">' + kartuHtml + '</div>' +
              '<div class="gelar-simpan-row">' +
                '<button type="button" class="u-simpan-btn">💾 Simpan Survey User Ini</button>' +
                '<span class="gelar-simpan-info">Berlaku hanya untuk user terpilih.</span>' +
              '</div>' +
            '</div>';
    }

    document.getElementById('sub-user').addEventListener('click', function(e) {
        const t = e.target;
        if (!t.classList) return;

        // ⚡ Terapkan: isi otomatis SEMUA slot dengan survey bernilai terdekat
        // ke target (total poin ÷ jumlah penyelesaian), tanpa nilai kembar
        // selama stok cukup.
        if (t.classList.contains('u-terapkan-btn')) {
            const total = parseInt(document.getElementById('u-total').value, 10) || 0;
            if (total <= 0) {
                showNotification('Isi dulu kolom "Total poin gambar user" dengan angka lebih dari 0.', 'error');
                return;
            }
            const asg = getUserAssign(userPilih) || { tier: TIERS_ADMIN[0].name, seq: [], total: 0 };
            const tier = TIERS_ADMIN.find(x => x.name === (asg.tier || TIERS_ADMIN[0].name)) || TIERS_ADMIN[0];
            const aktif = stock.filter(x => x.enabled);
            const pool = aktif.length ? aktif : stock;
            if (!pool.length) {
                showNotification('Belum ada survey di Daftar Survey.', 'error');
                return;
            }
            const terpakai = {};
            const seq = [];
            for (let i = 0; i < tier.soal; i++) {
                const target = poinPerGambar(tier, total, i);
                const sisa = pool.filter(x => !terpakai[x.file]);
                const cari = sisa.length ? sisa : pool;   // stok habis? boleh pakai ulang
                let terbaik = null, selisih = Infinity;
                cari.forEach(function(x) {
                    const d = Math.abs((x.points || 0) - target);
                    if (d < selisih) { selisih = d; terbaik = x; }
                });
                if (!terbaik) break;
                terpakai[terbaik.file] = true;
                seq.push(terbaik.file);
            }
            simpanUserAssign(userPilih, { tier: tier.name, seq: seq, total: total, luncur: asg.luncur === true });
            const rata = Math.round(total / Math.max(1, tier.soal));
            addLog(session ? session.username : 'admin',
                '⚡ Terapkan total poin ' + fmtPoin(total) + ' untuk @' + userPilih + ' — ' +
                seq.length + ' slot terisi otomatis (≈ ' + fmtPoin(rata) + ' poin/gambar)');
            showNotification('⚡ ' + seq.length + ' slot terisi otomatis dengan survey bernilai mendekati ' +
                fmtPoin(rata) + ' poin per gambar.', 'success');
            renderUserPanel();
            return;
        }

        if (t.classList.contains('u-isi') || t.classList.contains('u-ganti')) {
            const slot = parseInt(t.getAttribute('data-slot'), 10);
            userSlotPilih = (userSlotPilih === slot) ? -1 : slot;
            renderUserPanel();
            return;
        }
        if (t.classList.contains('u-luncur-btn') || t.classList.contains('u-batal-btn')) {
            const asg = getUserAssign(userPilih) || { tier: TIERS_ADMIN[0].name, seq: [] };
            const terisi = (asg.seq || []).filter(f => f && stock.some(x => x.file === f)).length;
            const akanLuncur = t.classList.contains('u-luncur-btn');
            if (akanLuncur && terisi === 0) {
                showNotification('❌ Isi dulu minimal 1 slot gambar sebelum meluncurkan survey untuk user ini.', 'error');
                return;
            }
            const asgBaru = { tier: asg.tier || TIERS_ADMIN[0].name, seq: asg.seq || [], total: parseInt(asg.total, 10) || 0, luncur: akanLuncur };
            simpanUserAssign(userPilih, asgBaru);
            showNotification(akanLuncur ?
                '🚀 Survey untuk @' + userPilih + ' DILUNCURKAN — akses pengerjaan survey user ini kini AKTIF.' :
                '⏸️ Akses survey @' + userPilih + ' ditarik — user menunggu peluncuran berikutnya.', 'success');
            addLog(session ? session.username : 'admin',
                (akanLuncur ? '🚀 Meluncurkan survey user @' + userPilih + ' (' + terisi + ' slot)' : '⏸️ Menarik akses survey user @' + userPilih));
            renderUserPanel();
            return;
        }
        if (t.classList.contains('u-hapus')) {
            const slot = parseInt(t.getAttribute('data-slot'), 10);
            const asg = getUserAssign(userPilih) || { tier: TIERS_ADMIN[0].name, seq: [] };
            const seq = Array.isArray(asg.seq) ? asg.seq : [];
            seq[slot] = null;
            simpanUserAssign(userPilih, { tier: asg.tier || TIERS_ADMIN[0].name, seq: seq, total: asg.total || 0, luncur: asg.luncur === true });
            addLog(session ? session.username : 'admin', 'Mengosongkan slot #' + (slot + 1) + ' survey user @' + userPilih);
            renderUserPanel();
            return;
        }
        if (t.classList.contains('u-simpan-btn')) {
            const asg = getUserAssign(userPilih) || { tier: TIERS_ADMIN[0].name, seq: [] };
            simpanUserAssign(userPilih, { tier: asg.tier || TIERS_ADMIN[0].name, seq: asg.seq || [], total: parseInt(asg.total, 10) || 0, luncur: asg.luncur === true });
            showNotification('✅ Survey untuk user @' + userPilih + ' tersimpan — berlaku saat user itu bermain.', 'success');
            addLog(session ? session.username : 'admin', 'Menyimpan survey khusus untuk user @' + userPilih);
            return;
        }
    });

    document.getElementById('sub-user').addEventListener('change', function(e) {
        const t = e.target;
        if (!t.classList) return;
        if (t.id === 'u-pilih-user') { userPilih = t.value; userSlotPilih = -1; renderUserPanel(); return; }
        if (t.id === 'u-pilih-tier') {
            const asg = getUserAssign(userPilih) || {};
            simpanUserAssign(userPilih, { tier: t.value, seq: asg.seq || [], total: parseInt(asg.total, 10) || 0, luncur: asg.luncur === true });
            renderUserPanel();
            return;
        }
        if (t.classList.contains('u-slot-select')) {
            const slot = parseInt(t.getAttribute('data-slot'), 10);
            const asg = getUserAssign(userPilih) || { tier: TIERS_ADMIN[0].name, seq: [] };
            const seq = Array.isArray(asg.seq) ? asg.seq : [];
            seq[slot] = t.value || null;
            userSlotPilih = -1;
            simpanUserAssign(userPilih, { tier: asg.tier || TIERS_ADMIN[0].name, seq: seq, total: parseInt(asg.total, 10) || 0, luncur: asg.luncur === true });
            addLog(session ? session.username : 'admin', 'Mengisi slot #' + (slot + 1) + ' user @' + userPilih +
                (t.value ? ' dengan "' + ((stock.find(x => x.file === t.value) || {}).label || '?') + '"' : ' (kosong)'));
            renderUserPanel();
            return;
        }
    });

    document.getElementById('sub-user').addEventListener('input', function(e) {
        const t = e.target;
        if (t.id !== 'u-total') return;
        const asg = getUserAssign(userPilih) || { tier: TIERS_ADMIN[0].name, seq: [] };
        simpanUserAssign(userPilih, { tier: asg.tier || TIERS_ADMIN[0].name, seq: asg.seq || [], total: parseInt(t.value, 10) || 0, luncur: asg.luncur === true });
        addLog(session ? session.username : 'admin', 'Total poin gambar user @' + userPilih + ' = ' + (parseInt(t.value, 10) || 0));
    });

    document.getElementById('gelar-panels').addEventListener('input', function(e) {
        const t = e.target;
        // Edit langsung gambar survey di deretan misi gelar
        if (t.classList && (t.classList.contains('g-task-label') || t.classList.contains('g-task-points'))) {
            const idx = parseInt(t.getAttribute('data-idx'), 10);
            if (isNaN(idx) || !stock[idx]) return;
            if (t.classList.contains('g-task-label')) stock[idx].label = t.value;
            else {
                stock[idx].points = parseInt(t.value, 10) || 0;
                // Badge pada gambar ikut berubah langsung saat diketik
                const kartu = t.closest('.mini-card');
                const bv = kartu && kartu.querySelector('.img-badge .bv');
                if (bv) bv.textContent = fmtPoin(stock[idx].points);
            }
            saveOverrides();
            jadwalkanSimpanConfig();
            return;
        }
        if (!t.getAttribute || !t.getAttribute('data-field')) return;
        const panel = t.closest('.gelar-panel');
        if (!panel) return;
        const nama = panel.querySelector('.gelar-head h3').textContent;
        const tierAktif = TIERS_ADMIN.find(x => x.name === nama);
        if (!tierAktif) return;
        const field = t.getAttribute('data-field');
        const nilai = parseInt(t.value, 10) || 0;

        // Total poin gambar: disimpan terpisah (dt_panelis_poin),
        // bukan properti tingkatan. Dipakai untuk menyesuaikan nilai
        // poin yang tampil di gambar secara otomatis.
        if (field === 'total_poin') {
            simpanTotalPoin(tierAktif, nilai);
            addLog(session ? session.username : 'admin',
                'Total poin gambar tingkatan ' + tierAktif.name + (nilai > 0 ?
                    ' diset ' + nilai.toLocaleString('id-ID') + ' (≈ ' +
                    poinPerGambar(tierAktif, nilai, 0).toLocaleString('id-ID') + ' poin/gambar)' : ' dihapus (kembali ke nilai asli survey)'));
            renderGelarPanel(TIERS_ADMIN.indexOf(tierAktif));
            return;
        }

        tierAktif[field] = nilai;
        simpanSetelanGelar();
        addLog(session ? session.username : 'admin',
            'Mengubah tingkatan ' + tierAktif.name + ' — ' +
            (field === 'bonus' ? 'bonus jadi ' + nilai + '%'
             : field === 'soal' ? 'penyelesaian jadi ' + nilai
             : 'keberhasilan jadi ' + nilai + '%'));
        // Perbarui estimasi tanpa membangun ulang input
        const rata = Math.round(rataPoinSurveyAktif());
        const estimasi = Math.round(tierAktif.soal * rata * (1 + tierAktif.bonus / 100));
        const estimasiEl = panel.querySelector('.gelar-estimasi strong');
        if (estimasiEl) estimasiEl.textContent = estimasi + ' poin';
    });

    // ===== Folder Hub: simpan otomatis via File System Access API =====
    const FOLDER_OK = typeof window.showDirectoryPicker === 'function';
    let imagesDir = null;          // handle folder images/
    let folderButuhIzin = false;   // izin perlu diminta ulang setelah buka ulang panel
    let timerConfig = null;

    function idbOpen() {
        return new Promise((resolve, reject) => {
            const rq = indexedDB.open('dt-admin-hub', 1);
            rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
            rq.onsuccess = () => resolve(rq.result);
            rq.onerror = () => reject(rq.error);
        });
    }
    async function idbSet(kunci, nilai) {
        try {
            const db = await idbOpen();
            await new Promise((res, rej) => {
                const tx = db.transaction('kv', 'readwrite');
                tx.objectStore('kv').put(nilai, kunci);
                tx.oncomplete = () => res();
                tx.onerror = () => rej(tx.error);
            });
        } catch (e) { /* abaikan */ }
    }
    async function idbGet(kunci) {
        try {
            const db = await idbOpen();
            return await new Promise((res) => {
                const tx = db.transaction('kv', 'readonly');
                const rq = tx.objectStore('kv').get(kunci);
                rq.onsuccess = () => res(rq.result || null);
                rq.onerror = () => res(null);
            });
        } catch (e) { return null; }
    }

    function updateFolderStatus() {
        const el = document.getElementById('folder-status');
        const btn = document.getElementById('folder-connect-btn');
        if (!el || !btn) return;
        if (imagesDir && !folderButuhIzin) {
            el.textContent = '✅ Terhubung ke "' + imagesDir.name + '" — upload & setelan tersimpan otomatis';
            btn.textContent = '🔁 Ganti Folder';
        } else if (imagesDir && folderButuhIzin) {
            el.textContent = '🔒 Klik tombol untuk memberi izin folder lagi';
            btn.textContent = '🔓 Izinkan Akses Folder';
        } else if (!FOLDER_OK) {
            el.textContent = '⚠️ Browser ini tidak mendukung simpan otomatis — pakai tombol Download config.js';
            btn.style.display = 'none';
        } else {
            el.textContent = 'Belum terhubung — upload masih lewat draft';
        }
    }

    async function hubConnect() {
        if (!FOLDER_OK) return;
        try {
            if (imagesDir && folderButuhIzin) {
                let granted = false;
                try {
                    const izin = await imagesDir.requestPermission({ mode: 'readwrite' });
                    granted = izin === 'granted';
                } catch (e) { granted = false; }
                if (!granted) {
                    // Izin senyap gagal — pastikan dialog pemilih folder muncul
                    const dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'dt-images' });
                    imagesDir = dir;
                    await idbSet('imagesDir', dir);
                }
                folderButuhIzin = false;
                updateFolderStatus();
                await pulihkanStockDariFolder();
                return;
            }
            const dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'dt-images' });
            imagesDir = dir;
            folderButuhIzin = false;
            await idbSet('imagesDir', dir);
            addLog(session ? session.username : 'admin', 'Menghubungkan folder images/ untuk simpan otomatis');
            updateFolderStatus();
            showNotification('Folder terhubung — upload & setelan tersimpan otomatis!', 'success');
            await pulihkanStockDariFolder();
        } catch (e) { /* pengguna membatalkan */ }
    }

    // Pulihkan daftar survey: baca config.js LANGSUNG dari folder yang terhubung
    async function pulihkanStockDariFolder() {
        if (!imagesDir || folderButuhIzin) return false;
        try {
            const fh = await imagesDir.getFileHandle('config.js');
            const file = await fh.getFile();
            const text = await file.text();
            const daftar = new Function(text + '\n;return (typeof GAME_IMAGES !== "undefined") ? GAME_IMAGES : [];')();
            if (daftar && daftar.length) {
                window.GAME_IMAGES = daftar;
                muatStockDariConfig();
                const b = document.querySelector('.config-warning');
                if (b) b.remove();
                updateDashboard();
                renderStock();
                updateUserTable();
                showNotification('Daftar survey dipulihkan dari folder — ' + stock.length + ' survey!', 'success');
                addLog(session ? session.username : 'admin', 'Memulihkan config.js dari folder terhubung (' + stock.length + ' survey)');
                return true;
            }
        } catch (e) { /* config.js tidak ditemukan di folder itu */ }
        return false;
    }

    async function hubRestore() {
        if (!FOLDER_OK) { updateFolderStatus(); return; }
        const h = await idbGet('imagesDir');
        if (!h) { updateFolderStatus(); return; }
        imagesDir = h;
        try {
            const izin = await h.queryPermission({ mode: 'readwrite' });
            folderButuhIzin = izin !== 'granted';
        } catch (e) { folderButuhIzin = true; }
        updateFolderStatus();
    }

    async function hubWriteFile(relPath, blob) {
        if (!imagesDir || folderButuhIzin) return false;
        try {
            const bagian = relPath.split('/');
            const namaFile = bagian.pop();
            let dir = imagesDir;
            for (const p of bagian) dir = await dir.getDirectoryHandle(p, { create: true });
            const fh = await dir.getFileHandle(namaFile, { create: true });
            const w = await fh.createWritable();
            await w.write(blob);
            await w.close();
            return true;
        } catch (e) {
            showNotification('Gagal menulis file: ' + e.message, 'error');
            return false;
        }
    }

    function jadwalkanSimpanConfig() {
        if (!imagesDir || folderButuhIzin) return;
        // PENGAMAN: jangan pernah menulis config.js saat daftar survey kosong
        if (!stock.length && !stockDrafts.length) {
            showNotification('Penulisan config.js dibatalkan — daftar survey kosong (mencegah file rusak).', 'error');
            return;
        }
        clearTimeout(timerConfig);
        timerConfig = setTimeout(hubSimpanConfig, 800);
    }

    async function hubSimpanConfig() {
        if (!imagesDir || folderButuhIzin) return;
        if (!stock.length && !stockDrafts.length) return; // pengaman dobel
        const semua = stock.concat(stockDrafts.map(function(d) {
            return { file: 'images/generated/' + slugify(d.label) + '.png',
                     label: d.label, points: d.points || 0, enabled: d.enabled };
        }));
        const lines = semua.map(function(x) {
            return '    { file: "' + x.file + '", label: "' +
                   String(x.label).replace(/"/g, '\\"') + '", points: ' + (x.points || 0) +
                   ', enabled: ' + !!x.enabled + ' },';
        });
        const content = '// ============================================================\n' +
            '// KONFIGURASI GAMBAR GAME - Digital Turbine.ink\n' +
            '// Terakhir diperbarui otomatis: ' + new Date().toLocaleString('id-ID') + '\n' +
            '// ============================================================\n\n' +
            'const GAME_IMAGES = [\n' + lines.join('\n') + '\n];\n';
        const ok = await hubWriteFile('config.js', new Blob([content], { type: 'text/javascript' }));
        if (ok) addLog(session ? session.username : 'admin', 'config.js diperbarui otomatis (folder terhubung)');
        return ok;
    }

    document.getElementById('folder-connect-btn').addEventListener('click', hubConnect);
    hubRestore();

    // ===== Filter galeri: lihat gambar apa saja yang akan ditampilkan =====
    let filterStock = 'all';

    document.getElementById('gallery-filter').addEventListener('click', function(e) {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        document.querySelectorAll('#gallery-filter .filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        filterStock = btn.getAttribute('data-f');
        renderStock();
    });

    // ===== Setelan tersimpan otomatis (localStorage) =====
    // Perubahan aktif/nonaktif, label, dan poin langsung disimpan di browser,
    // jadi tidak hilang saat panel ditutup. Download config.js hanya perlu
    // kalau mau perubahan berlaku permanen / di browser lain.

    function loadOverrides() {
        try {
            return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
        } catch (e) {
            return {};
        }
    }

    function applyOverrides() {
        const ov = loadOverrides();
        stock.forEach(function(item) {
            const o = ov[item.file];
            if (!o) return;
            if (typeof o.label === 'string') item.label = o.label;
            if (typeof o.points === 'number') item.points = o.points;
            if (typeof o.enabled === 'boolean') item.enabled = o.enabled;
        });
    }

    function saveOverrides() {
        const ov = {};
        stock.forEach(function(item) {
            ov[item.file] = { label: item.label, points: item.points || 0, enabled: !!item.enabled };
        });
        try {
            localStorage.setItem(OVERRIDES_KEY, JSON.stringify(ov));
        } catch (e) { /* penyimpanan penuh — abaikan */ }
    }

    applyOverrides();

    // ===== User NYATA: dari akun yang terdaftar lewat halaman survey =====
    function muatUserTerdaftar() {
        const daftarAkun = loadJSON('dt_pemain_akun', []);
        const urutan = loadJSON('dt_user_urutan', {});
        const hariIni = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
        return (Array.isArray(daftarAkun) ? daftarAkun : []).map(function(a, i) {
            const kRw = 'dt_u_' + String(a.username).toLowerCase().replace(/[^a-z0-9_-]/g, '') + '__riwayat';
            let riwayat = [];
            try { riwayat = JSON.parse(localStorage.getItem(kRw) || '[]') || []; } catch (e) { riwayat = []; }
            const asg = urutan[a.username] || null;
            const beku = asg && asg.beku === true;
            const saldoServer = loadJSON('dt_server_saldo', {});
            // Hasil NYATA: riwayat server (utama) atau lokal (jika user main di browser ini)
            const rwServer = loadJSON('dt_server_riwayat', {});
            const riwayatNyata = (Array.isArray(rwServer[a.username]) && rwServer[a.username].length) ? rwServer[a.username] : riwayat;
            const berhasil = riwayatNyata.filter(r => r.ok).length;
            const gagalN = riwayatNyata.length - berhasil;
            const terakhir = riwayatNyata.slice(0, 3).map(r => (r.ok ? '✅ ' : '❌ ') + (r.label || 'Survey'));
            // Tingkatan: yang sedang dikerjakan (dari server) + yang sudah selesai
            const misiSrv = loadJSON('dt_server_misi', {})[a.username] || null;
            const selesaiTier = {};
            riwayatNyata.forEach(function(r) {
                if (r.ok && r.label && r.label.indexOf('Misi Selesai') === 0 && r.tier) {
                    selesaiTier[r.tier] = (selesaiTier[r.tier] || 0) + 1;
                }
            });
            const daftarSelesai = Object.keys(selesaiTier).map(function(t) { return t + ' ×' + selesaiTier[t]; }).join(', ');
            return {
                id: i + 1,
                username: a.username,
                name: a.nama || a.username,
                demo: a.demo === true,
                status: beku ? 'beku' : ((asg && asg.luncur === true) ? 'active' : 'inactive'),
                saldo: parseInt(saldoServer[a.username], 10) || 0,
                hariIni: riwayatNyata.filter(r => r.tanggal === hariIni).length,
                total: riwayatNyata.length,
                berhasil: berhasil,
                gagal: gagalN,
                terakhir: terakhir,
                misiAktif: misiSrv,
                selesaiTier: daftarSelesai
            };
        });
    }
    let users = muatUserTerdaftar();

    // Parse waktu dari berbagai format (ISO / id-ID) untuk pengurutan
    function parseWaktu(str) {
        if (!str) return 0;
        if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
            const t = Date.parse(str);
            if (!isNaN(t)) return t;
        }
        const bulan = { jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, jun: 5, jul: 6,
                        agu: 7, ags: 7, sep: 8, okt: 9, nov: 10, des: 11 };
        const m = String(str).replace(/\./g, ':').match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s+(\d{1,2}):(\d{2})/);
        if (m) {
            const b = bulan[m[2].toLowerCase().slice(0, 3)];
            if (b !== undefined) return new Date(+m[3], b, +m[1], +m[4], +m[5]).getTime();
        }
        const t2 = Date.parse(str);
        return isNaN(t2) ? 0 : t2;
    }

    // Aktivitas NYATA dari semua sumber data
    function muatAktivitasNyata() {
        const hasil = [];
        // 1) Log aktivitas (admin & sistem) — dari server, log per akun admin
        const sumberLog = logServer.length ? logServer : loadJSON(LOGS_KEY, []);
        sumberLog.slice(0, 15).forEach(function(l) {
            hasil.push({ user: l.actor || 'sistem', action: l.action || '', time: l.waktu || l.time || '' });
        });
        // 2) Riwayat survey per user (dari server)
        const rwS = loadJSON('dt_server_riwayat', {});
        Object.keys(rwS).forEach(function(u) {
            const akun = users.find(x => String(x.username).toLowerCase() === String(u).toLowerCase());
            const namaTampil = akun ? akun.name : '@' + u;
            rwS[u].slice(0, 4).forEach(function(r) {
                hasil.push({
                    user: namaTampil,
                    action: (r.ok ? '✅ menyelesaikan survey "' : '❌ mencoba survey "') + (r.label || '') + '"',
                    time: ((r.tanggal || '') + ' ' + (r.waktu || '')).trim()
                });
            });
        });
        // 3) Progres misi aktif per user (dari server)
        const mS = loadJSON('dt_server_misi', {});
        Object.keys(mS).forEach(function(u) {
            const m = mS[u];
            const akun = users.find(x => String(x.username).toLowerCase() === String(u).toLowerCase());
            hasil.push({
                user: akun ? akun.name : '@' + u,
                action: '🧭 sedang mengerjakan ' + (m.emoji || '') + ' ' + (m.tier || '') +
                        ' (' + (m.step || 0) + ' penyelesaian)',
                time: ''
            });
        });
        // 4) Pendaftaran akun baru
        loadJSON('dt_pemain_akun', []).forEach(function(a) {
            if (a.dibuat) hasil.push({ user: a.nama || a.username, action: '🎉 mendaftar akun baru', time: a.dibuat });
        });
        // Urutkan terbaru dulu, ambil 12 teratas
        hasil.sort(function(a, b) { return parseWaktu(b.time) - parseWaktu(a.time); });
        return hasil.slice(0, 12);
    }

    // Initialize dashboard
    function updateDashboard() {
        document.getElementById('total-images').textContent = stock.length + stockDrafts.length;
        document.getElementById('total-aktif').textContent = stock.concat(stockDrafts).filter(x => x.enabled).length;
        document.getElementById('total-users').textContent = users.length;
        const luncur = users.filter(u => u.status === 'active').length;
        const elLuncur = document.getElementById('total-luncur');
        if (elLuncur) elLuncur.textContent = luncur;

        // Total poin yang sudah DITUKARKAN user via kode (dari registri server)
        let totalTukar = 0;
        const regKode = loadJSON('dt_server_kode', {});
        const terpakai = loadJSON('dt_server_kode_terpakai', {});
        Object.keys(terpakai).forEach(function(k) {
            const reg = regKode[k];
            if (reg && reg.tipe === 'kurangi') return;   // pengurangan bukan penukaran
            if (reg) {
                totalTukar += parseInt(reg.amount, 10) || 0;
            } else {
                // Kode lawas matematis: nilai terenkode di 4 karakter pertama
                const m = /^DT-([0-9A-Z]{4})-/.exec(k);
                if (m) totalTukar += parseInt(m[1], 36) || 0;
            }
        });
        const elTukar = document.getElementById('total-tukar');
        if (elTukar) elTukar.textContent = fmtPoin(totalTukar);

        // Aktivitas NYATA (log + riwayat + misi + pendaftaran)
        const activityList = document.getElementById('activity-list');
        activityList.innerHTML = '';
        const aktivitas = muatAktivitasNyata();
        if (!aktivitas.length) {
            activityList.innerHTML = '<div class="activity-item"><div class="activity-content"><span class="activity-action">Belum ada aktivitas — aktivitas user & admin akan muncul di sini.</span></div></div>';
            return;
        }
        aktivitas.forEach(function(a) {
            const activityItem = document.createElement('div');
            activityItem.className = 'activity-item';
            activityItem.innerHTML =
                '<div class="activity-content">' +
                  '<span class="user-name">' + escapeHtml(a.user) + '</span>' +
                  '<span class="activity-action">' + escapeHtml(a.action) + '</span>' +
                  '<span class="activity-time">' + escapeHtml(a.time || '') + '</span>' +
                '</div>';
            activityList.appendChild(activityItem);
        });
    }

    // ===== Stok Survey: render & interaksi =====
    function updateStockSummary() {
        // Semua survey = stok config + draft yang baru diupload
        const semua = stock.concat(stockDrafts);
        const aktif = semua.filter(x => x.enabled).length;
        document.getElementById('stock-total').textContent = semua.length;
        document.getElementById('stock-active').textContent = aktif;
        document.getElementById('stock-inactive').textContent = semua.length - aktif;
        document.getElementById('stock-draft').textContent = stockDrafts.length;
    }

    function escapeHtml(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // Path gambar untuk panel admin (di subfolder Admin/) perlu awalan ../
    function srcGambar(file) {
        const f = String(file || '');
        return (f.indexOf('blob:') === 0 || f.indexOf('http') === 0 || f.indexOf('data:') === 0)
            ? f : '../' + f;
    }

    function fmtPoin(n) {
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    function stockCardHtml(item, idx, isDraft) {
        return `
                <div class="foto-wrap">
                  <img src="${srcGambar(item.file)}" alt="${escapeHtml(item.label)}">
                  <div class="img-badge"><span class="bs">✦</span><span class="bv">${fmtPoin(item.points || 0)}</span></div>
                </div>
                <div class="stock-body">
                    ${isDraft ? '<span class="stock-badge">DRAFT</span>' : ''}
                    <input type="text" class="stock-label" value="${escapeHtml(item.label)}" data-idx="${idx}" data-draft="${isDraft ? 1 : 0}">
                    <input type="number" class="stock-points" value="${item.points || 0}" min="0" data-idx="${idx}" data-draft="${isDraft ? 1 : 0}">
                    <label class="stock-toggle">
                        <input type="checkbox" class="stock-enabled" data-idx="${idx}" data-draft="${isDraft ? 1 : 0}" ${item.enabled ? 'checked' : ''}>
                        Aktif di survey
                    </label>
                    <div class="stock-file">${escapeHtml(item.file)}</div>
                    ${isDraft ? `<button type="button" class="stock-delete" data-idx="${idx}">Hapus draft</button>` : ''}
                </div>`;
    }

    function renderStock() {
        const galleryGrid = document.getElementById('gallery-grid');
        galleryGrid.innerHTML = '';

        stock.forEach(function(item, idx) {
            // Filter: lihat hanya yang ditampilkan / yang disimpan
            if (filterStock === 'aktif' && !item.enabled) return;
            if (filterStock === 'nonaktif' && item.enabled) return;
            const card = document.createElement('div');
            card.className = 'stock-card' + (item.enabled ? ' aktif' : '');
            card.innerHTML = stockCardHtml(item, idx, false);
            galleryGrid.appendChild(card);
        });

        stockDrafts.forEach(function(item, idx) {
            const card = document.createElement('div');
            card.className = 'stock-card draft';
            card.innerHTML = stockCardHtml(item, idx, true);
            galleryGrid.appendChild(card);
        });

        updateStockSummary();
    }

    // Interaksi kartu (delegasi)
    const galleryGrid = document.getElementById('gallery-grid');
    galleryGrid.addEventListener('input', function(e) {
        const t = e.target;
        const idx = parseInt(t.getAttribute('data-idx'), 10);
        if (isNaN(idx)) return;
        const list = t.getAttribute('data-draft') === '1' ? stockDrafts : stock;
        if (t.classList.contains('stock-label')) list[idx].label = t.value;
        if (t.classList.contains('stock-points')) {
            list[idx].points = parseInt(t.value, 10) || 0;
            // Badge pada gambar ikut berubah langsung saat diketik
            const kartu = t.closest('.stock-card, .mini-card');
            const bv = kartu && kartu.querySelector('.img-badge .bv');
            if (bv) bv.textContent = fmtPoin(list[idx].points);
        }
        if (t.getAttribute('data-draft') !== '1') {
            saveOverrides();
            jadwalkanSimpanConfig(); // tulis config.js otomatis jika folder terhubung
        }
    });
    galleryGrid.addEventListener('change', function(e) {
        const t = e.target;
        if (t.classList.contains('stock-enabled')) {
            const idx = parseInt(t.getAttribute('data-idx'), 10);
            const list = t.getAttribute('data-draft') === '1' ? stockDrafts : stock;
            list[idx].enabled = t.checked;
            if (t.getAttribute('data-draft') !== '1') {
                saveOverrides();
                jadwalkanSimpanConfig(); // config.js diperbarui otomatis
                addLog(session ? session.username : 'admin',
                    (t.checked ? 'Mengaktifkan' : 'Menonaktifkan') + ' survey "' + list[idx].label + '"');
            }
            renderStock();
        }
    });
    galleryGrid.addEventListener('click', function(e) {
        const t = e.target;
        if (t.classList.contains('stock-delete')) {
            stockDrafts.splice(parseInt(t.getAttribute('data-idx'), 10), 1);
            renderStock();
        }
    });

    // Upload gambar baru (draft — file asli disalin manual ke folder images/)
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('image-upload');

    uploadArea.addEventListener('click', function(e) {
        if (e.target === uploadArea || e.target === uploadArea.querySelector('.upload-label')) {
            fileInput.click();
        }
    });

    fileInput.addEventListener('change', function() {
        if (this.files.length > 0) {
            handleFiles(this.files);
            this.value = '';
        }
    });

    // Cocokkan nama file dengan katalog survey -> ambil poin sesuai badge di gambarnya
    function cariPoinDariKatalog(label) {
        const bersih = String(label).toLowerCase().replace(/[^a-z0-9]/g, '');
        const cocok = stock.find(x =>
            String(x.label).toLowerCase().replace(/[^a-z0-9]/g, '') === bersih);
        return cocok ? (cocok.points || 0) : null;
    }

    async function handleFiles(files) {
        let tersimpan = 0, draft = 0;
        for (const file of Array.from(files)) {
            if (!file.type.startsWith('image/')) continue;
            const label = file.name.replace(/\.[^.]+$/, '');
            const poinKatalog = cariPoinDariKatalog(label);
            const poin = poinKatalog !== null ? poinKatalog : 100;
            if (imagesDir && !folderButuhIzin) {
                // Simpan otomatis: file beneran masuk folder images/generated/
                const slug = slugify(label) + '-' + Date.now().toString(36);
                const ext = (file.name.split('.').pop() || 'png').toLowerCase();
                const rel = 'generated/' + slug + '.' + ext;
                const ok = await hubWriteFile(rel, file);
                if (ok) {
                    stock.push({ file: 'images/' + rel, label: label,
                                 points: poin, enabled: false });
                    saveOverrides();
                    tersimpan++;
                    continue;
                }
            }
            // Fallback (folder belum terhubung): jadi draft
            stockDrafts.push({
                file: URL.createObjectURL(file),
                label: label,
                points: poin,
                enabled: false,
                draft: true
            });
            draft++;
        }
        if (tersimpan) {
            jadwalkanSimpanConfig(); // daftarkan ke config.js otomatis
            addLog(session ? session.username : 'admin',
                'Menyimpan ' + tersimpan + ' gambar baru otomatis ke folder images/');
        }
        renderStock();
        if (tersimpan && !draft) showNotification(tersimpan + ' gambar tersimpan otomatis ke folder images/ & terdaftar di config.js!', 'success');
        else if (tersimpan && draft) showNotification(tersimpan + ' tersimpan otomatis, ' + draft + ' jadi draft (folder tidak siap).', 'info');
        else if (draft) showNotification('Draft ditambahkan! Hubungkan folder images/ supaya tersimpan otomatis.', 'info');
    }

    function slugify(name) {
        return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    // Download config.js hasil pengaturan stok
    function downloadConfig() {
        const semua = stock.concat(stockDrafts.map(function(d) {
            return {
                file: 'images/generated/' + slugify(d.label) + '.png',
                label: d.label,
                points: d.points || 0,
                enabled: d.enabled
            };
        }));

        const lines = semua.map(function(x) {
            return '    { file: "' + x.file + '", label: "' +
                   String(x.label).replace(/"/g, '\\"') + '", points: ' + (x.points || 0) +
                   ', enabled: ' + !!x.enabled + ' },';
        });

        const content = '// ============================================================\n' +
            '// KONFIGURASI GAMBAR GAME - Digital Turbine.ink\n' +
            '// Dihasilkan otomatis dari Panel Admin pada ' + new Date().toLocaleString('id-ID') + '\n' +
            '// ============================================================\n\n' +
            'const GAME_IMAGES = [\n' + lines.join('\n') + '\n];\n';

        const blob = new Blob([content], { type: 'text/javascript' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'config.js';
        a.click();
        addLog(session ? session.username : 'admin', 'Mendownload config.js baru');
        showNotification('config.js baru berhasil di-download!', 'success');
    }

    document.getElementById('save-config-btn').addEventListener('click', downloadConfig);

    // Reset setelan tersimpan -> kembali persis seperti config.js
    document.getElementById('reset-config-btn').addEventListener('click', function() {
        localStorage.removeItem(OVERRIDES_KEY);
        stock.forEach(function(item, i) {
            const src = (typeof GAME_IMAGES !== 'undefined' ? GAME_IMAGES : []).find(g => g.file === item.file);
            if (src) stock[i] = { ...src };
        });
        renderStock();
        addLog(session ? session.username : 'admin', 'Reset setelan gambar ke config.js');
        jadwalkanSimpanConfig();
        showNotification('Setelan dikembalikan sesuai config.js', 'success');
    });

    // Update user table (menggunakan renderer utama)
    function updateUserTable() {
        displayUsers(users);
    }

    // Settings form handling — tersimpan & langsung berlaku di halaman survey
    const SETTINGS_KEY = 'dt_game_settings';

    function isiFormPengaturan() {
        const st = loadJSON(SETTINGS_KEY, {});
        document.getElementById('game-title').value = st.judul || 'Digital Turbine.ink';
        document.getElementById('game-description').value = st.deskripsi || 'Pilih tingkatan, jalankan misi, selesaikan survey, kumpulkan poin!';
        document.getElementById('game-sambutan').value = st.sambutan || 'Selamat datang! Pilih tingkatan panelismu, selesaikan misi, dan kumpulkan poin!';
        document.getElementById('kontak-wa').value = st.wa || '';
        document.getElementById('kontak-email').value = st.email || '';
    }

    const settingsForm = document.getElementById('settings-form');
    settingsForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const settings = {
            judul: document.getElementById('game-title').value.trim(),
            deskripsi: document.getElementById('game-description').value.trim(),
            sambutan: document.getElementById('game-sambutan').value.trim(),
            wa: document.getElementById('kontak-wa').value.trim(),
            email: document.getElementById('kontak-email').value.trim()
        };
        saveJSON(SETTINGS_KEY, settings);

        addLog(session ? session.username : 'admin', 'Menyimpan pengaturan (sambutan & kontak promosi)');
        showNotification('Pengaturan disimpan & langsung berlaku di halaman survey!', 'success');
    });

    isiFormPengaturan();

    // Search functionality
    const userSearch = document.getElementById('user-search');
    userSearch.addEventListener('input', function() {
        const searchTerm = this.value.toLowerCase();
        const filteredUsers = users.filter(user =>
            user.name.toLowerCase().includes(searchTerm) ||
            user.username.toLowerCase().includes(searchTerm)
        );

        displayUsers(filteredUsers);
    });

    // Filter functionality
    const userFilter = document.getElementById('user-filter');
    userFilter.addEventListener('change', function() {
        const filterValue = this.value;
        let filteredUsers = [...users];

        if (filterValue === 'active') {
            filteredUsers = users.filter(user => user.status === 'active');
        } else if (filterValue === 'inactive') {
            filteredUsers = users.filter(user => user.status === 'inactive');
        } else if (filterValue === 'beku') {
            filteredUsers = users.filter(user => user.status === 'beku');
        }

        displayUsers(filteredUsers);
    });

    // Display users function — data nyata + aksi Luncurkan/Tarik/Hapus
    function displayUsers(userList) {
        // Bersihkan menu yatim (yang sudah dipindah ke body saat sebelumnya terbuka)
        document.querySelectorAll('body > .atur-menu').forEach(function(m) { m.remove(); });
        const userTableBody = document.getElementById('user-table-body');
        userTableBody.innerHTML = '';

        const infoUser = document.getElementById('user-info');
        if (infoUser) infoUser.textContent =
            'Menampilkan ' + userList.length + ' user terdaftar (termasuk akun demo) — ' +
            'data dibaca dari penyimpanan browser ini. User baru muncul setelah mendaftar lewat halaman login survey.';

        if (!userList.length) {
            userTableBody.innerHTML =
                '<tr><td colspan="8" style="text-align:center;padding:26px;color:#666;">' +
                'Belum ada user terdaftar. User mendaftar lewat halaman login survey (login.html).</td></tr>';
            return;
        }

        userList.forEach(user => {
            const beku = user.status === 'beku';
            const aktif = user.status === 'active';
            const statusTeks = beku ? '🧊 Dibekukan' : (aktif ? '🟢 Aktif' : '⚪ Menunggu');
            const aksiLuncur = (aktif && !beku) ? 'tarik' : 'luncur';
            const teksLuncur = (aktif && !beku) ? '⏸️ Tarik Luncurkan' : '🚀 Luncurkan Survey';
            const row = document.createElement('tr');
            const infoTingkatan = user.misiAktif
                ? '<b>' + escapeHtml((user.misiAktif.emoji || '') + ' ' + (user.misiAktif.tier || '')) + '</b><br><span class="progres-kecil">Progres: ' + (user.misiAktif.step || 0) + '/' + (function(){ const t = TIERS_ADMIN.find(x => x.name === user.misiAktif.tier); return t ? t.soal : '?'; })() + ' penyelesaian</span>'
                : (user.selesaiTier ? '<span class="progres-kecil">✔ Selesai: ' + escapeHtml(user.selesaiTier) + '</span>' : '<span class="progres-kecil">—</span>');
            const hasilHtml = '<span class="hasil-ringkas">✅ ' + user.berhasil + ' berhasil · ❌ ' + user.gagal + ' belum</span>' +
                (user.terakhir.length ? '<br><span class="hasil-terakhir" title="' + escapeHtml(user.terakhir.join(' | ')) + '">' + escapeHtml(user.terakhir.join(' | ')) + '</span>' : '');
            const bisaHapus = hasPerm('hapus_user');
            row.innerHTML = `
                <td>${user.id}</td>
                <td><b>${escapeHtml(user.name)}</b>${user.demo ? ' <span class="user-demo-tag">[demo]</span>' : ''}</td>
                <td>@${escapeHtml(user.username)}</td>
                <td class="saldo-cell">💰 <b>${fmtPoin(user.saldo)}</b></td>
                <td class="tingkatan-cell">${infoTingkatan}</td>
                <td class="hasil-cell">${hasilHtml}</td>
                <td><span class="status-${user.status}">${statusTeks}</span></td>
                <td>${user.hariIni}</td>
                <td>${user.total}</td>
                <td>
                    <div class="atur-wrap">
                        <button class="action-btn atur-btn" data-atur="${escapeHtml(user.username)}">⚙️ Atur</button>
                        <div class="atur-menu hidden">
                            <button data-aksi="tambah" data-user="${escapeHtml(user.username)}">➕ Tambah Poin</button>
                            <button data-aksi="kurangi" data-user="${escapeHtml(user.username)}">➖ Kurangi Poin</button>
                            <button data-aksi="sandi" data-user="${escapeHtml(user.username)}">🔑 Ubah Kata Sandi</button>
                            <div class="atur-pisah"></div>
                            <button data-aksi="${aksiLuncur}" data-user="${escapeHtml(user.username)}">${teksLuncur}</button>
                            <button data-aksi="riwayat" data-user="${escapeHtml(user.username)}">📜 Riwayat Survey</button>
                            <button data-aksi="riwayat_poin" data-user="${escapeHtml(user.username)}">📜 Riwayat Poin</button>
                            <div class="atur-pisah"></div>
                            <button data-aksi="${beku ? 'buka' : 'bekukan'}" data-user="${escapeHtml(user.username)}">${beku ? '🔓 Buka Bekuan' : '🧊 Bekukan akun'}</button>
                            ${bisaHapus ? '<button data-aksi="hapus" data-user="' + escapeHtml(user.username) + '" class="bahaya">🗑️ Hapus akun</button>' : ''}
                        </div>
                    </div>
                </td>
            `;
            userTableBody.appendChild(row);
        });
    }

    // Aksi tombol di tabel user (menu Atur)
    // PENTING: menu Atur DIPINDAH ke <body> saat dibuka — maka klik item
    // harus ditangkap di level DOKUMEN (delegasi global), bukan wadah tabel,
    // agar semua submenu berfungsi walau menu sudah keluar dari tabel.
    document.addEventListener('click', function(e) {
        // Tombol ⚙️ Atur → buka/tutup menu tarik-turun
        const aturBtn = e.target.closest('button[data-atur]');
        if (aturBtn) {
            const wrap = aturBtn.closest('.atur-wrap');
            // Menu bisa saja sudah DIPINDAH ke <body> (sesi sebelumnya) —
            // cari di kedua tempat agar tidak error null
            let menu = wrap.querySelector('.atur-menu');
            if (!menu) menu = document.getElementById('atur-menu-aktif');
            if (!menu) {
                // Menu hilang (mis. dibersihkan saat pembaruan data) —
                // bangun ulang baris tabel lalu ambil menunya
                displayUsers(users);
                menu = wrap.querySelector('.atur-menu');
            }
            if (!menu) return;
            const sedangTerbuka = !menu.classList.contains('hidden');
            document.querySelectorAll('.atur-menu').forEach(function(m) {
                m.classList.add('hidden');
            });
            if (sedangTerbuka) return;
            // Menu DILEPAS dari kotak tabel: posisi FIXED dihitung dari
            // posisi tombol di layar → tidak pernah tertimpa wadah tabel.
            menu.style.position = 'fixed';
            menu.style.width = '240px';       // KUNCI lebar — cegah menu menyusut
            menu.style.top = '0px';
            menu.style.left = '0px';
            menu.style.right = 'auto';
            menu.style.bottom = 'auto';
            menu.style.zIndex = '3000';       // selalu paling atas
            menu.style.background = '#ffffff';
            menu.style.border = '1px solid #d5d9e6';
            menu.style.borderRadius = '12px';
            menu.style.boxShadow = '0 10px 30px rgba(0,0,0,.3)';
            menu.style.overflow = 'hidden';
            menu.style.padding = '6px 0';
            // KUNCI: pindahkan menu ke <body> → keluar dari wadah tabel
            // (overflow wadah tidak bisa memotongnya lagi)
            // + beri id agar klik berikutnya tetap bisa menemukannya
            menu.id = 'atur-menu-aktif';
            document.body.appendChild(menu);
            menu.classList.remove('buka-atas');
            menu.classList.remove('hidden');

            const kotakB = aturBtn.getBoundingClientRect();
            const lebar = 240;
            const tinggi = menu.offsetHeight || 280;

            // Horizontal: rata kanan dengan tombol; digeser bila keluar layar
            let kiri = kotakB.right - lebar;
            if (kiri < 8) kiri = 8;
            if (kiri + lebar > window.innerWidth - 8) kiri = window.innerWidth - 8 - lebar;
            menu.style.left = kiri + 'px';

            // Vertikal: di bawah tombol; bila muat layar habis → di ATAS tombol
            let atas = kotakB.bottom + 6;
            if (atas + tinggi > window.innerHeight - 8) {
                atas = Math.max(8, kotakB.top - tinggi - 6);
            }
            menu.style.top = atas + 'px';
            menu.scrollTop = 0;
            return;
        }
        const btn = e.target.closest('button[data-aksi]');
        if (!btn) return;
        const uname = btn.getAttribute('data-user');
        const aksi = btn.getAttribute('data-aksi');

        if (aksi === 'luncur' || aksi === 'tarik') {
            const luncur = aksi === 'luncur';
            // Ambil penugasan TERBARU dari server (bukan hanya memori browser ini),
            // gabungkan dengan lokal, lalu SINKRONKAN ke server — agar berlaku
            // untuk user di perangkat mana pun.
            fetch('/api/data', { headers: kepalaAdmin() })
                .then(function(r) { return r.json(); })
                .then(function(d) {
                    const urutan = loadJSON('dt_user_urutan', {});
                    const dariServer = (d && d.urutan && (d.urutan[uname] || d.urutan[uname.toLowerCase()])) || null;
                    const asg = urutan[uname] || dariServer || { tier: TIERS_ADMIN[0].name, seq: [], total: 0 };
                    const seqGabungan = (asg.seq && asg.seq.length) ? asg.seq : ((dariServer && dariServer.seq) ? dariServer.seq : []);
                    const terisi = seqGabungan.filter(f => f && stock.some(x => x.file === f)).length;
                    if (luncur && terisi === 0) {
                        showNotification('Isi dulu slot survey user ini di Kelola Survey → 👤 Per User, lalu Luncurkan.', 'error');
                        return;
                    }
                    const asgBaru = {
                        tier: asg.tier || TIERS_ADMIN[0].name,
                        seq: seqGabungan,
                        total: parseInt(asg.total, 10) || 0,
                        luncur: luncur,
                        beku: asg.beku === true || (dariServer && dariServer.beku === true)
                    };
                    urutan[uname] = asgBaru;
                    saveJSON('dt_user_urutan', urutan);
                    kirimUserUrutanServer(uname, asgBaru);   // SINKRON ke server → user terkunci/aktif di semua perangkat
                    addLog(session ? session.username : 'admin',
                        (luncur ? '🚀 Meluncurkan survey user @' + uname + ' (' + terisi + ' slot)' : '⏸️ Menarik akses survey user @' + uname));
                    showNotification(luncur ?
                        '🚀 Survey @' + uname + ' diluncurkan — akses pengerjaan survey user ini AKTIF.' :
                        '⏸️ Akses survey @' + uname + ' ditarik.', 'success');
                    users = muatUserTerdaftar();
                    updateUserTable();
                    updateDashboard();
                })
                .catch(function() { showNotification('Server tidak tersedia — aksi gagal.', 'error'); });
            return;
        }

        if (aksi === 'tambah' || aksi === 'kurangi') {
            const tanya = aksi === 'tambah'
                ? '➕ Tambah BERAPA poin untuk @' + uname + '?'
                : '➖ Kurangi BERAPA poin dari @' + uname + '?';
            const jumlah = parseInt(prompt(tanya, '100'), 10);
            if (!jumlah || jumlah < 1) return;
            const delta = (aksi === 'tambah') ? jumlah : -jumlah;
            fetch('/api/saldo-ubah', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ username: uname, delta: delta })
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    // Umpan balik transparan: berapa yang benar-benar berubah
                    const sebelum = (hasil.sebelum !== undefined) ? hasil.sebelum : null;
                    const berubah = (hasil.berubah !== undefined) ? hasil.berubah : jumlah;
                    const macet = (aksi === 'kurangi' && berubah < jumlah);
                    let pesan;
                    if (macet) {
                        pesan = '⚠️ Saldo @' + uname + ' hanya ' + fmtPoin(sebelum !== null ? sebelum : 0) +
                            ' poin — pengurangan berhenti di 0 (terpotong ' + fmtPoin(berubah) + ').' +
                            ' Saldo sekarang: ' + fmtPoin(hasil.saldo) + ' poin.' +
                            ' Isi dulu lewat kode top-up atau Tambah Poin.';
                    } else {
                        pesan = '✅ Saldo @' + uname + ' sekarang: ' + fmtPoin(hasil.saldo) + ' poin';
                    }
                    addLog(session ? session.username : 'admin',
                        (aksi === 'tambah' ? '➕ Menambah ' : '➖ Mengurangi ') + jumlah + ' poin untuk @' + uname +
                        ' — saldo sekarang: ' + fmtPoin(hasil.saldo));
                    showNotification(pesan, macet ? 'info' : 'success');
                    // Segarkan saldo dari server lalu perbarui tabel
                    segarkanDariServer(function() {
                        users = muatUserTerdaftar();
                        updateUserTable();
                        updateDashboard();
                    });
                } else {
                    showNotification((hasil && hasil.pesan) || 'Gagal mengubah saldo.', 'error');
                }
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
            return;
        }

        if (aksi === 'bekukan' || aksi === 'buka') {
            const urutan = loadJSON('dt_user_urutan', {});
            const asgLokal = urutan[uname] || null;
            fetch('/api/data', { headers: kepalaAdmin() })
                .then(function(r) { return r.json(); })
                .then(function(d) {
                    const dariServer = (d && d.urutan && (d.urutan[uname] || d.urutan[uname.toLowerCase()])) || null;
                    const dasar = asgLokal || dariServer || { tier: TIERS_ADMIN[0].name, seq: [], total: 0 };
                    const asg = {
                        tier: dasar.tier || TIERS_ADMIN[0].name,
                        seq: (dasar.seq && dasar.seq.length) ? dasar.seq : ((dariServer && dariServer.seq) ? dariServer.seq : []),
                        total: parseInt(dasar.total, 10) || 0,
                        luncur: (dariServer && dariServer.luncur === true) || dasar.luncur === true,
                        beku: (aksi === 'bekukan')
                    };
                    urutan[uname] = asg;
                    saveJSON('dt_user_urutan', urutan);
                    kirimUserUrutanServer(uname, asg);   // sinkron ke server → user terkunci
            addLog(session ? session.username : 'admin',
                (asg.beku ? '🧊 Membekukan akun @' + uname : '🔓 Membuka bekuan akun @' + uname));
                showNotification(asg.beku ?
                    '🧊 Akun @' + uname + ' dibekukan — user tidak bisa mengerjakan survey.' :
                    '🔓 Bekuan @' + uname + ' dibuka.', 'success');
                users = muatUserTerdaftar();
                updateUserTable();
                updateDashboard();
                })
                .catch(function() { showNotification('Server tidak tersedia — aksi gagal.', 'error'); });
            return;
        }

        if (aksi === 'riwayat') {
            tampilRiwayatUser(uname);
            return;
        }

        if (aksi === 'sandi') {
            // 🔑 Admin: ganti kata sandi panelis (di-hash server)
            const baru = prompt('🔑 Kata sandi BARU untuk @' + uname + ' (min. 6 karakter):', '');
            if (baru === null) return;
            if (baru.trim().length < 6) { showNotification('Kata sandi minimal 6 karakter.', 'error'); return; }
            fetch('/api/user-sandi', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ username: uname, sandiBaru: baru.trim() })
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    showNotification('🔑 Kata sandi @' + uname + ' berhasil diganti.', 'success');
                    addLog(session ? session.username : 'admin', '🔑 Mengganti kata sandi user @' + uname);
                } else {
                    showNotification((hasil && hasil.pesan) || 'Gagal mengubah kata sandi.', 'error');
                }
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
            return;
        }

        if (aksi === 'riwayat_poin') {
            fetch('/api/riwayat-poin', { method: 'POST', headers: kepalaAdmin(), body: JSON.stringify({ username: uname }) })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) tampilRiwayatPoin(uname, hasil.daftar || []);
                else showNotification('Gagal memuat riwayat poin.', 'error');
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
            return;
        }

        if (aksi === 'hapus') {
            // HANYA role dengan izin khusus "Hapus User" yang boleh menghapus
            if (!hasPerm('hapus_user')) {
                showNotification('🚫 Role "' + (session ? session.role : '') + '" tidak punya izin Hapus User!', 'error');
                return;
            }
            if (!confirm('Hapus akun "' + uname + '" beserta survey khususnya?')) return;
            // tutup menu yang terbuka
            document.querySelectorAll('.atur-menu').forEach(function(m) { m.classList.add('hidden'); });
            saveJSON('dt_pemain_akun', loadJSON('dt_pemain_akun', []).filter(a => a.username !== uname));
            const urutan = loadJSON('dt_user_urutan', {});
            delete urutan[uname];
            saveJSON('dt_user_urutan', urutan);
            kirimAkunHapusServer(uname);   // hapus juga di data terpusat
            addLog(session ? session.username : 'admin', 'Menghapus akun user @' + uname);
            users = muatUserTerdaftar();
            updateUserTable();
            updateDashboard();
            showNotification('Akun dihapus.', 'success');
        }
    });

    // 📜 Modal riwayat POIN seorang user
    function tampilRiwayatPoin(uname, daftar) {
        const lama = document.getElementById('riwayat-poin-modal');
        if (lama) lama.remove();
        const modal = document.createElement('div');
        modal.id = 'riwayat-poin-modal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(10,10,18,.65);z-index:3000;display:flex;align-items:center;justify-content:center;';
        const isi = daftar.length ? daftar.map(function(r) {
            const warna = String(r.jumlah || '').charAt(0) === '−' || String(r.jumlah || '').charAt(0) === '-' ? '#b23b3b' : '#1d8a53';
            return '<div style="padding:8px 12px;background:#f5f6fa;border-radius:8px;margin-bottom:6px;font-size:13px;color:#222;display:flex;justify-content:space-between;gap:10px;">' +
                '<span>' + escapeHtml(r.waktu || '') + ' — <b>' + escapeHtml(r.jenis || '') + '</b>' +
                ((r.ket && r.ket !== r.jenis) ? ' <span style="color:#889;">(' + escapeHtml(r.ket) + ')</span>' : '') + '</span>' +
                '<span style="font-weight:700;color:' + warna + ';white-space:nowrap;">' + escapeHtml(r.jumlah || '') +
                ' <span style="color:#555;font-weight:400;">(saldo ' + escapeHtml(r.saldo || '') + ')</span></span>' +
                '</div>';
        }).join('') : '<p style="color:#777;font-size:13px;">Belum ada pergerakan poin untuk user ini.</p>';
        modal.innerHTML =
            '<div style="background:#fff;border-radius:14px;max-width:640px;width:94%;max-height:80vh;overflow:auto;padding:20px 22px;">' +
              '<h3 style="margin:0 0 4px;color:#111;font-size:16px;">📜 Riwayat Poin — @' + escapeHtml(uname) + '</h3>' +
              '<p style="margin:0 0 12px;color:#777;font-size:12px;">' + daftar.length + ' pergerakan terakhir (potongan survey, pembayaran tingkatan, ubah admin, tukar kode)</p>' +
              isi +
              '<button id="rp-modal-tutup" style="margin-top:12px;padding:9px 18px;border:none;border-radius:8px;background:#232332;color:#fff;font-weight:600;cursor:pointer;font-family:inherit;">Tutup</button>' +
            '</div>';
        document.body.appendChild(modal);
        modal.addEventListener('click', function(ev) { if (ev.target === modal) modal.remove(); });
        const tutupP = document.getElementById('rp-modal-tutup');
        if (tutupP) tutupP.addEventListener('click', function() { modal.remove(); });
    }

    // 📜 Modal riwayat survey seorang user
    function tampilRiwayatUser(uname) {
        const rwS = loadJSON('dt_server_riwayat', {})[uname] || [];
        const kLokal = 'dt_u_' + String(uname).toLowerCase().replace(/[^a-z0-9_-]/g, '') + '__riwayat';
        let lokal = [];
        try { lokal = JSON.parse(localStorage.getItem(kLokal) || '[]') || []; } catch (e) { lokal = []; }
        const daftar = rwS.length ? rwS : lokal;

        const lama = document.getElementById('riwayat-user-modal');
        if (lama) lama.remove();
        const modal = document.createElement('div');
        modal.id = 'riwayat-user-modal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(10,10,18,.65);z-index:3000;display:flex;align-items:center;justify-content:center;';
        const isi = daftar.length ? daftar.map(function(r) {
            return '<div style="padding:8px 12px;background:#f5f6fa;border-radius:8px;margin-bottom:6px;font-size:13px;color:#222;">' +
                (r.ok ? '✅' : '❌') + ' <b>' + escapeHtml(r.label || 'Survey') + '</b>' +
                ' — ' + escapeHtml(r.tier || '') +
                ' — ' + escapeHtml(((r.tanggal || '') + ' ' + (r.waktu || '')).trim()) +
                '</div>';
        }).join('') : '<p style="color:#777;font-size:13px;">Belum ada riwayat pengerjaan untuk user ini.</p>';
        modal.innerHTML =
            '<div style="background:#fff;border-radius:14px;max-width:560px;width:92%;max-height:80vh;overflow:auto;padding:20px 22px;">' +
              '<h3 style="margin:0 0 4px;color:#111;font-size:16px;">📜 Riwayat Survey — @' + escapeHtml(uname) + '</h3>' +
              '<p style="margin:0 0 12px;color:#777;font-size:12px;">Total ' + daftar.length + ' catatan pengerjaan</p>' +
              isi +
              '<button id="rw-modal-tutup" style="margin-top:12px;padding:9px 18px;border:none;border-radius:8px;background:#232332;color:#fff;font-weight:600;cursor:pointer;font-family:inherit;">Tutup</button>' +
            '</div>';
        document.body.appendChild(modal);
        modal.addEventListener('click', function(ev) { if (ev.target === modal) modal.remove(); });
        const tutup = document.getElementById('rw-modal-tutup');
        if (tutup) tutup.addEventListener('click', function() { modal.remove(); });
    }

    // 💸 Daftar permintaan penarikan poin (dari semua user)
    function renderTarik() {
        const kotak = document.getElementById('tarik-daftar');
        if (!kotak) return;
        const semua = loadJSON('dt_server_tarik', {});
        const baris = [];
        Object.keys(semua).forEach(function(u) {
            (semua[u] || []).forEach(function(r) {
                baris.push({ u: u, r: r });
            });
        });
        if (!baris.length) { kotak.innerHTML = '<p style="color:#777;font-size:13px;">Belum ada permintaan penarikan.</p>'; return; }
        kotak.innerHTML = baris.map(function(x) {
            const r = x.r;
            const menunggu = r.status === 'menunggu';
            const rupiah = fmtPoin(parseInt(r.jumlah, 10) * 8700);
            return '<div style="padding:10px 14px;background:#f5f6fa;border-radius:10px;margin-bottom:8px;font-size:13px;color:#222;">' +
                '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
                '<span><b>@' + escapeHtml(x.u) + '</b> menarik <b>' + fmtPoin(r.jumlah) + ' poin</b> ≈ Rp ' + rupiah + '</span>' +
                '<span>' + (menunggu ? '🟡 Menunggu' : '🟢 Diterima ' + escapeHtml(r.waktuProses || '')) + '</span>' +
                '</div>' +
                '<div style="color:#555;margin-top:3px;">🏦 ' + escapeHtml(r.bank || '-') + ' • ' + escapeHtml(r.norek || '-') + ' • ' + escapeHtml(r.nama || '-') +
                ' — ' + escapeHtml(r.waktu || '') + '</div>' +
                (menunggu ? '<button type="button" class="save-btn" data-tarik-user="' + escapeHtml(x.u) + '" data-tarik-id="' + escapeHtml(r.id) + '" style="margin-top:8px;padding:7px 14px;font-size:13px;">✅ Accept</button>' +
                    ' <button type="button" data-tolak-user="' + escapeHtml(x.u) + '" data-tolak-id="' + escapeHtml(r.id) + '" style="margin-top:8px;padding:7px 14px;font-size:13px;border:none;border-radius:8px;background:#dc3545;color:#fff;font-weight:600;cursor:pointer;font-family:inherit;">❌ Tolak</button>' : '') +
                '</div>';
        }).join('');
    }
    document.addEventListener('click', function(e) {
        const b = e.target.closest('button[data-tarik-id]');
        if (!b) return;
        const u = b.getAttribute('data-tarik-user');
        const id = b.getAttribute('data-tarik-id');
        if (!confirm('Tandai permintaan penarikan ' + id + ' dari @' + u + ' sebagai DITERIMA?\nPastikan transfer bank sudah dilakukan.')) return;
        fetch('/api/tarik-terima', { method: 'POST', headers: kepalaAdmin(), body: JSON.stringify({ username: u, id: id }) })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    showNotification('✅ Penarikan ' + id + ' ditandai DITERIMA.', 'success');
                    addLog(session ? session.username : 'admin', '💸 Menerima penarikan poin ' + id + ' (@' + u + ')');
                    segarkanDariServer(function() { renderTarik(); users = muatUserTerdaftar(); updateUserTable(); });
                } else showNotification((hasil && hasil.pesan) || 'Gagal memproses.', 'error');
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
    });
    // Tutup semua menu Atur saat klik di luar / saat tabel di-scroll
    document.addEventListener('click', function(e) {
        if (!e.target.closest || !e.target.closest('.atur-wrap')) {
            document.querySelectorAll('.atur-menu').forEach(function(m) { m.classList.add('hidden'); });
        }
    });
    window.addEventListener('scroll', function() {
        document.querySelectorAll('.atur-menu').forEach(function(m) { m.classList.add('hidden'); });
    }, true);   // capture: menangkap juga scroll di dalam wadah tabel
    window.addEventListener('resize', function() {
        document.querySelectorAll('.atur-menu').forEach(function(m) { m.classList.add('hidden'); });
    });

    // Notification function
    function showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 25px;
            background: ${type === 'success' ? '#28a745' : (type === 'info' ? '#f7b500' : '#dc3545')};
            color: white;
            border-radius: 5px;
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    // Add animation styles
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);

    // ===== Top-Up Poin Manual =====
    const topupForm = document.getElementById('topup-form');
    const topupResult = document.getElementById('topup-result');
    const topupCodeDisplay = document.getElementById('topup-code-display');
    const topupMeta = document.getElementById('topup-meta');
    const topupCopyBtn = document.getElementById('topup-copy');

    // 🧹 Bersihkan riwayat penukaran (kode yang sudah dipakai dihilangkan)
    const topupBersih = document.getElementById('topup-bersih');
    if (topupBersih) {
        topupBersih.addEventListener('click', function() {
            if (!confirm('Hapus SEMUA riwayat penukaran?\nKode yang sudah ditukarkan akan dihilangkan dari daftar dan TIDAK bisa dipakai ulang.')) return;
            fetch('/api/riwayat-tukar-bersih', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: '{}'
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    // Buang entri yang sudah ditukarkan dari riwayat lokal
                    fetch('/api/data', { headers: kepalaAdmin() })
                        .then(function(r2) { return r2.json(); })
                        .then(function(d) {
                            const sisaReg = (d && d.kode) || {};
                            const sisa = getTopupHistory().filter(function(h) {
                                const k = (h.code || '').toUpperCase();
                                return !(sisaReg[k] === undefined && k.indexOf('DT-') === 0);
                            });
                            // pertahankan: kode yang masih ada di registri (aktif) + kode lawas
                            localStorage.setItem('topup_history', JSON.stringify(sisa.slice(0, 50)));
                            renderTopupHistory();
                            showNotification('🧹 ' + (hasil.jumlah || 0) + ' riwayat penukaran dibersihkan.', 'success');
                            addLog(session ? session.username : 'admin', 'Membersihkan riwayat penukaran (' + (hasil.jumlah || 0) + ' kode)');
                        })
                        .catch(function() { renderTopupHistory(); });
                } else {
                    showNotification('Gagal membersihkan riwayat.', 'error');
                }
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
        });
    }
    const topupHistoryEl = document.getElementById('topup-history');

    function getTopupHistory() {
        try {
            return JSON.parse(localStorage.getItem('topup_history') || '[]');
        } catch (e) {
            return [];
        }
    }

    function renderTopupHistory() {
        const items = getTopupHistory();
        if (!items.length) {
            topupHistoryEl.innerHTML = '<span style="color:#8a8a9e;">Belum ada kode yang dibuat.</span>';
            return;
        }
        // Status pemakaian diambil dari registri server (terpusat)
        fetch('/api/data', { headers: kepalaAdmin() })
            .then(function(r) { return r.json(); })
            .then(function(d) {
                const reg = (d && d.kode) || {};
                topupHistoryEl.innerHTML = items.map(function(item) {
                    const k = item.code ? item.code.toUpperCase() : '';
                    const regK = reg[k];
                    let status = '● Aktif (belum dipakai)';
                    let infoPakai = '';
                    if (regK && regK.status === 'dipakai') {
                        status = '✔ DITUKARKAN';
                        infoPakai = ' oleh @' + (regK.dipakaiOleh || '?') +
                            (regK.dipakaiWaktu ? ' — ' + new Date(regK.dipakaiWaktu).toLocaleString('id-ID') : '');
                    } else if (!regK) {
                        status = '● Belum terdaftar (terdaftar saat ditukar)';
                    }
                    const tipe = item.tipe === 'kurangi' ? '➖ Kurangi' : '➕ Tambah';
                    return '<div style="padding:8px 12px; background:#f8f9fa; border-radius:8px; margin-bottom:6px; color:#333;">' +
                           tipe + ' <strong style="letter-spacing:1px;">' + item.code + '</strong>' +
                           ' — ' + item.amount + ' poin' +
                           (item.user ? ' (untuk ' + item.user + ')' : '') +
                           ' — <strong style="color:' + ((regK && regK.status === 'dipakai') ? '#1d8a53' : '#b8860b') + '">' + status + '</strong>' +
                           (infoPakai ? '<span style="color:#666;">' + infoPakai + '</span>' : '') +
                           ' <span style="color:#999;">— dibuat: ' + item.time + '</span></div>';
                }).join('');
            })
            .catch(function() {
                topupHistoryEl.innerHTML = items.map(function(item) {
                    return '<div style="padding:8px 12px; background:#f8f9fa; border-radius:8px; margin-bottom:6px; color:#333;">' +
                           '<strong style="letter-spacing:1px;">' + item.code + '</strong>' +
                           ' — ' + item.amount + ' poin' +
                           (item.user ? ' (untuk ' + item.user + ')' : '') +
                           ' <span style="color:#999;">— ' + item.time + '</span></div>';
                }).join('');
            });
    }

    if (topupForm) {
        topupForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const amount = parseInt(document.getElementById('topup-amount').value, 10);
            const user = document.getElementById('topup-user').value.trim();
            const tipe = document.getElementById('topup-tipe').value;

            if (!amount || amount < 1) {
                showNotification('Jumlah poin tidak valid!', 'error');
                return;
            }

            // Kode ACAK & UNIK — tidak pernah sama walau jumlah poinnya sama
            const karakter = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            const riwayatAda = getTopupHistory().map(function(h) { return h.code; });
            let kode = null;
            for (let coba = 0; coba < 40; coba++) {
                let a = '', b = '';
                for (let i = 0; i < 4; i++) {
                    a += karakter[Math.floor(Math.random() * karakter.length)];
                    b += karakter[Math.floor(Math.random() * karakter.length)];
                }
                const c = 'DT-' + a + '-' + b;
                if (!riwayatAda.includes(c)) { kode = c; break; }
            }
            if (!kode) {
                showNotification('Gagal membuat kode unik — tekan Generate lagi.', 'error');
                return;
            }

            // Daftarkan kode ke registri server (terpusat, sekali pakai)
            fetch('/api/kode-buat', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ kode: kode, amount: amount, user: user, tipe: tipe })
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok === false) {
                    showNotification(hasil.pesan || 'Kode bentrok — tekan Generate lagi.', 'error');
                    return;
                }
                topupCodeDisplay.textContent = kode;
                topupMeta.textContent = (tipe === 'kurangi' ? '➖ Kurangi ' : '➕ Tambah ') + amount + ' poin' + (user ? ' — untuk ' + user : '');
                topupResult.style.display = 'block';
                addLog(session ? session.username : 'admin',
                    'Membuat kode ' + (tipe === 'kurangi' ? 'pengurangan ' : 'top-up ') + kode +
                    ' (' + amount + ' poin' + (user ? ', untuk ' + user : '') + ')');
                const history = getTopupHistory();
                history.unshift({ code: kode, amount: amount, user: user, tipe: tipe,
                                  time: new Date().toLocaleString('id-ID') });
                localStorage.setItem('topup_history', JSON.stringify(history.slice(0, 50)));
                renderTopupHistory();
                showNotification('Kode berhasil dibuat & terdaftar di server (sekali pakai)!', 'success');
            })
            .catch(function() {
                // Server tidak tersedia — kode tetap dibuat (terdaftar saat ditukar)
                topupCodeDisplay.textContent = kode;
                topupMeta.textContent = (tipe === 'kurangi' ? '➖ Kurangi ' : '➕ Tambah ') + amount + ' poin' + (user ? ' — untuk ' + user : '') + ' (server tidak tersedia)';
                topupResult.style.display = 'block';
                const history = getTopupHistory();
                history.unshift({ code: kode, amount: amount, user: user, tipe: tipe,
                                  time: new Date().toLocaleString('id-ID') });
                localStorage.setItem('topup_history', JSON.stringify(history.slice(0, 50)));
                renderTopupHistory();
                showNotification('Kode dibuat (server tidak tersedia — akan terdaftar saat ditukar).', 'info');
            });
        });

        topupCopyBtn.addEventListener('click', function() {
            const code = topupCodeDisplay.textContent;
            if (navigator.clipboard) {
                navigator.clipboard.writeText(code).then(function() {
                    showNotification('Kode disalin!', 'success');
                });
            } else {
                showNotification('Kode: ' + code, 'success');
            }
        });

        renderTopupHistory();
    }

    // Initialize
    applySession();
    renderLogs();
    renderRoles();
    renderAdminChat();
    updateDashboard();
    renderStock();
    updateStockSummary();
    updateUserTable();
    displayUsers(users);

    // Tarik data terpusat: akun yang mendaftar dari perangkat lain ikut muncul
    segarkanDariServer(function() {
        users = muatUserTerdaftar();
        updateUserTable();
        updateDashboard();
    });

    // Segarkan teks admin saat bahasa diganti lewat pemilih 🌐
    if (typeof window !== 'undefined') {
        window.__perbaruiTeksDinamis = function() {
            try { renderRoles(); } catch (e) { /* abaikan */ }
        };
    }

    // ===== Gateway Verifikasi OTP (SMTP & Fonnte) — dengan gerbang izin =====
    function bisaEmailOtp() { return hasPerm('otp_email'); }
    function bisaHpOtp() { return hasPerm('otp_hp'); }

    function terapkanAksesGateway() {
        const box = document.querySelector('.gateway-box');
        if (!box) return;
        const bisaE = bisaEmailOtp(), bisaH = bisaHpOtp();
        // Tanpa izin apa pun → seluruh blok gateway disembunyikan
        box.style.display = (bisaE || bisaH) ? '' : 'none';
        const eWrap = document.getElementById('gw-email-wrap');
        const fWrap = document.getElementById('gw-fonnte-wrap');
        if (eWrap) eWrap.style.display = bisaE ? '' : 'none';
        if (fWrap) fWrap.style.display = bisaH ? '' : 'none';
        const simpan = document.getElementById('gateway-simpan');
        if (simpan) simpan.style.display = (bisaE || bisaH) ? '' : 'none';
    }

    function muatGatewayForm() {
        if (!bisaEmailOtp() && !bisaHpOtp()) { terapkanAksesGateway(); return; }
        fetch('/api/gateway-lihat', { headers: kepalaAdmin() })
            .then(function(r) { return r.json(); })
            .then(function(g) {
                if (!g) return;
                if (bisaEmailOtp()) {
                    document.getElementById('gw-smtp-host').value = (g.smtp && g.smtp.host) || '';
                    document.getElementById('gw-smtp-port').value = (g.smtp && g.smtp.port) || 465;
                    document.getElementById('gw-smtp-user').value = (g.smtp && g.smtp.user) || '';
                    document.getElementById('gw-smtp-dari').value = (g.smtp && g.smtp.dari) || '';
                    document.getElementById('gw-smtp-pass').value = (g.smtp && g.smtp.passAda) ? '••••••' : '';
                }
                if (bisaHpOtp()) {
                    document.getElementById('gw-fonnte-token').value = (g.fonnte && g.fonnte.token) || '';
                }
                const st = document.getElementById('gateway-status');
                if (st) {
                    let html = '';
                    if (bisaEmailOtp()) html += '<span class="gw-chip ' + ((g.smtp && g.smtp.host) ? 'on' : 'off') + '">📧 Email: ' +
                        ((g.smtp && g.smtp.host) ? 'AKTIF' : 'belum diatur') + '</span>';
                    if (bisaHpOtp()) html += '<span class="gw-chip ' + ((g.fonnte && g.fonnte.tokenAda) ? 'on' : 'off') + '">📱 WhatsApp: ' +
                        ((g.fonnte && g.fonnte.tokenAda) ? 'AKTIF' : 'belum diatur') + '</span>';
                    st.innerHTML = html;
                }
                terapkanAksesGateway();
            })
            .catch(function() { /* offline */ });
    }

    const gatewaySimpan = document.getElementById('gateway-simpan');
    if (gatewaySimpan) {
        gatewaySimpan.addEventListener('click', function() {
            // Kirim HANYA bagian yang diizinkan role — bagian lain dipertahankan server
            const isi = {};
            if (bisaEmailOtp()) {
                isi.smtp = {
                    host: document.getElementById('gw-smtp-host').value.trim(),
                    port: document.getElementById('gw-smtp-port').value,
                    user: document.getElementById('gw-smtp-user').value.trim(),
                    dari: document.getElementById('gw-smtp-dari').value.trim(),
                    pass: document.getElementById('gw-smtp-pass').value
                };
            }
            if (bisaHpOtp()) {
                isi.fonnte = { token: document.getElementById('gw-fonnte-token').value.trim() };
            }
            fetch('/api/gateway-simpan', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify(isi)
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    showNotification('✅ Gateway verifikasi tersimpan — OTP dikirim nyata.', 'success');
                    addLog(session ? session.username : 'admin', 'Menyimpan gateway verifikasi OTP (email/WhatsApp)');
                    muatGatewayForm();
                } else {
                    showNotification('Gagal menyimpan gateway.', 'error');
                }
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
        });
        // Muat saat pengaturan dibuka
        const setNav = document.querySelector('.nav-btn[data-section="settings"]');
        if (setNav) {
            setNav.addEventListener('click', function() {
                muatGatewayForm();
                muatEditorSK();
                muatEditorKP();
                muatEditorPP();
                muatStatusKunci();
            });
        }
        muatGatewayForm();
        muatStatusKunci();
    }

    // ===== Editor Kebijakan Poin =====
    function muatEditorPP() {
        fetch('/api/konten', { headers: { 'ngrok-skip-browser-warning': 'true' } })
            .then(function(r) { return r.json(); })
            .then(function(k) {
                if (k && k.poin && k.poin.trim()) {
                    document.getElementById('pp-editor').value = k.poin;
                    setStatusPP('Konten tersimpan dimuat (terakhir diperbarui: ' + (k.tanggalPoin || '-') + ')');
                } else {
                    setStatusPP('Belum ada konten tersimpan — klik "Muat Konten" untuk mengambil isi bawaan halaman.');
                }
            })
            .catch(function() { setStatusPP('Server tidak tersedia.'); });
    }

    function setStatusPP(teks) {
        const el = document.getElementById('pp-editor-status');
        if (el) el.textContent = teks;
    }

    const ppMuat = document.getElementById('pp-muat');
    if (ppMuat) {
        ppMuat.addEventListener('click', function() {
            setStatusPP('Mengambil konten...');
            fetch('/api/konten', { headers: { 'ngrok-skip-browser-warning': 'true' } })
                .then(function(r) { return r.json(); })
                .then(function(k) {
                    if (k && k.poin && k.poin.trim()) {
                        document.getElementById('pp-editor').value = k.poin;
                        setStatusPP('Konten tersimpan dimuat (terakhir diperbarui: ' + (k.tanggalPoin || '-') + '). Edit lalu tekan Simpan.');
                        return;
                    }
                    return fetch('/kebijakan-poin.html', { headers: { 'ngrok-skip-browser-warning': 'true' } })
                        .then(function(r2) { return r2.text(); })
                        .then(function(hlm) {
                            const awal = hlm.indexOf('<!-- POIN-MULAI -->');
                            const akhir = hlm.indexOf('<!-- POIN-AKHIR -->');
                            if (awal >= 0 && akhir > awal) {
                                document.getElementById('pp-editor').value = hlm.slice(awal + 19, akhir).trim();
                                setStatusPP('Konten bawaan halaman dimuat. Edit lalu tekan Simpan.');
                            } else {
                                setStatusPP('Konten bawaan tidak ditemukan.');
                            }
                        });
                })
                .catch(function() { setStatusPP('Server tidak tersedia.'); });
        });
    }

    const ppSimpan = document.getElementById('pp-simpan');
    if (ppSimpan) {
        ppSimpan.addEventListener('click', function() {
            const isi = document.getElementById('pp-editor').value;
            if (!isi.trim()) { showNotification('Konten kosong — tidak disimpan.', 'error'); return; }
            fetch('/api/konten-simpan', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ poin: isi })
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    showNotification('✅ Kebijakan Poin tersimpan — halaman publik langsung menampilkan versi baru.', 'success');
                    addLog(session ? session.username : 'admin', 'Mengedit Kebijakan Poin');
                    setStatusPP('✅ Tersimpan ' + new Date().toLocaleString('id-ID'));
                } else {
                    showNotification('Gagal menyimpan.', 'error');
                }
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
        });
    }

    // ===== Kunci Admin API (disimpan per perangkat, dipakai semua aksi admin) =====
    function muatStatusKunci() {
        const st = document.getElementById('kunci-status');
        if (!st) return;
        let k = '';
        try { k = (JSON.parse(localStorage.getItem('dt_admin_kunci') || '{}') || {}).kunci || ''; } catch (e) {}
        st.innerHTML = k
            ? '<span class="gw-chip on">🔑 Kunci terpasang di perangkat ini</span>'
            : '<span class="gw-chip off">⚠️ Kunci BELUM diisi — aksi admin akan ditolak server</span>';
        const inp = document.getElementById('admin-kunci-input');
        if (inp && k) inp.value = k;
    }

    const kunciSimpan = document.getElementById('admin-kunci-simpan');
    if (kunciSimpan) {
        kunciSimpan.addEventListener('click', function() {
            const v = document.getElementById('admin-kunci-input').value.trim();
            try {
                localStorage.setItem('dt_admin_kunci', JSON.stringify({ kunci: v }));
                showNotification(v ? '🔑 Kunci admin tersimpan di perangkat ini.' : 'Kunci dikosongkan.', v ? 'success' : 'info');
                muatStatusKunci();
                muatGatewayForm();
            } catch (e) { /* abaikan */ }
        });
    }

    // ===== Editor Kebijakan Privasi =====
    function muatEditorKP() {
        fetch('/api/konten', { headers: { 'ngrok-skip-browser-warning': 'true' } })
            .then(function(r) { return r.json(); })
            .then(function(k) {
                if (k && k.privasi && k.privasi.trim()) {
                    document.getElementById('kp-editor').value = k.privasi;
                    setStatusKP('Konten tersimpan dimuat (terakhir diperbarui: ' + (k.tanggalPrivasi || '-') + ')');
                } else {
                    setStatusKP('Belum ada konten tersimpan — klik "Muat Konten" untuk mengambil isi bawaan halaman.');
                }
            })
            .catch(function() { setStatusKP('Server tidak tersedia.'); });
    }

    function setStatusKP(teks) {
        const el = document.getElementById('kp-editor-status');
        if (el) el.textContent = teks;
    }

    const kpMuat = document.getElementById('kp-muat');
    if (kpMuat) {
        kpMuat.addEventListener('click', function() {
            setStatusKP('Mengambil konten...');
            fetch('/api/konten', { headers: { 'ngrok-skip-browser-warning': 'true' } })
                .then(function(r) { return r.json(); })
                .then(function(k) {
                    if (k && k.privasi && k.privasi.trim()) {
                        document.getElementById('kp-editor').value = k.privasi;
                        setStatusKP('Konten tersimpan dimuat (terakhir diperbarui: ' + (k.tanggalPrivasi || '-') + '). Edit lalu tekan Simpan.');
                        return;
                    }
                    return fetch('/kebijakan-privasi.html', { headers: { 'ngrok-skip-browser-warning': 'true' } })
                        .then(function(r2) { return r2.text(); })
                        .then(function(hlm) {
                            const awal = hlm.indexOf('<!-- PRIV-MULAI -->');
                            const akhir = hlm.indexOf('<!-- PRIV-AKHIR -->');
                            if (awal >= 0 && akhir > awal) {
                                document.getElementById('kp-editor').value = hlm.slice(awal + 19, akhir).trim();
                                setStatusKP('Konten bawaan halaman dimuat. Edit lalu tekan Simpan.');
                            } else {
                                setStatusKP('Konten bawaan tidak ditemukan.');
                            }
                        });
                })
                .catch(function() { setStatusKP('Server tidak tersedia.'); });
        });
    }

    const kpSimpan = document.getElementById('kp-simpan');
    if (kpSimpan) {
        kpSimpan.addEventListener('click', function() {
            const isi = document.getElementById('kp-editor').value;
            if (!isi.trim()) { showNotification('Konten kosong — tidak disimpan.', 'error'); return; }
            fetch('/api/konten-simpan', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ privasi: isi })
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    showNotification('✅ Kebijakan Privasi tersimpan — halaman publik langsung menampilkan versi baru.', 'success');
                    addLog(session ? session.username : 'admin', 'Mengedit Kebijakan Privasi');
                    setStatusKP('✅ Tersimpan ' + new Date().toLocaleString('id-ID'));
                } else {
                    showNotification('Gagal menyimpan.', 'error');
                }
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
        });
    }

    // ===== Editor Syarat & Ketentuan =====
    function muatEditorSK() {
        fetch('/api/konten', { headers: { 'ngrok-skip-browser-warning': 'true' } })
            .then(function(r) { return r.json(); })
            .then(function(k) {
                if (k && k.syarat && k.syarat.trim()) {
                    document.getElementById('sk-editor').value = k.syarat;
                    setStatusSK('Konten tersimpan dimuat (terakhir diperbarui: ' + (k.tanggal || '-') + ')');
                } else {
                    setStatusSK('Belum ada konten tersimpan — klik "Muat Konten" untuk mengambil isi bawaan halaman.');
                }
            })
            .catch(function() { setStatusSK('Server tidak tersedia.'); });
    }

    function setStatusSK(teks) {
        const el = document.getElementById('sk-editor-status');
        if (el) el.textContent = teks;
    }

    const skMuat = document.getElementById('sk-muat');
    if (skMuat) {
        skMuat.addEventListener('click', function() {
            setStatusSK('Mengambil konten...');
            fetch('/api/konten', { headers: { 'ngrok-skip-browser-warning': 'true' } })
                .then(function(r) { return r.json(); })
                .then(function(k) {
                    if (k && k.syarat && k.syarat.trim()) {
                        document.getElementById('sk-editor').value = k.syarat;
                        setStatusSK('Konten tersimpan dimuat (terakhir diperbarui: ' + (k.tanggal || '-') + '). Edit lalu tekan Simpan.');
                        return;
                    }
                    // Belum pernah disimpan: ambil konten bawaan dari halaman S&K
                    return fetch('/syarat-ketentuan.html', { headers: { 'ngrok-skip-browser-warning': 'true' } })
                        .then(function(r2) { return r2.text(); })
                        .then(function(hlm) {
                            const awal = hlm.indexOf('<!-- SK-MULAI -->');
                            const akhir = hlm.indexOf('<!-- SK-AKHIR -->');
                            if (awal >= 0 && akhir > awal) {
                                document.getElementById('sk-editor').value = hlm.slice(awal + 17, akhir).trim();
                                setStatusSK('Konten bawaan halaman dimuat. Edit lalu tekan Simpan.');
                            } else {
                                setStatusSK('Konten bawaan tidak ditemukan.');
                            }
                        });
                })
                .catch(function() { setStatusSK('Server tidak tersedia.'); });
        });
    }

    const skSimpan = document.getElementById('sk-simpan');
    if (skSimpan) {
        skSimpan.addEventListener('click', function() {
            const isi = document.getElementById('sk-editor').value;
            if (!isi.trim()) { showNotification('Konten kosong — tidak disimpan.', 'error'); return; }
            fetch('/api/konten-simpan', {
                method: 'POST',
                headers: kepalaAdmin(),
                body: JSON.stringify({ syarat: isi })
            })
            .then(function(r) { return r.json(); })
            .then(function(hasil) {
                if (hasil && hasil.ok) {
                    showNotification('✅ Syarat & Ketentuan tersimpan — halaman publik langsung menampilkan versi baru.', 'success');
                    addLog(session ? session.username : 'admin', 'Mengedit Syarat & Ketentuan');
                    setStatusSK('✅ Tersimpan ' + new Date().toLocaleString('id-ID'));
                } else {
                    showNotification('Gagal menyimpan.', 'error');
                }
            })
            .catch(function() { showNotification('Server tidak tersedia.', 'error'); });
        });
    }

    // Fungsi global lawas (dipakai HTML cache lama) — tidak dipakai lagi
    window.admin = {
        editUser: function() { updateUserTable(); },
        deleteUser: function() { updateUserTable(); }
    };
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mulaiAdmin);
} else {
    mulaiAdmin();
}

// Penanda untuk alarm pemuatan di Admin/index.html:
// skrip panel berhasil termuat & terpasang penuh.
window.__adminSiap = true;
