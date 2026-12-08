/* ============================================================
   captcha-manusia.js — Gerbang Verifikasi Manusia
   Ditampilkan saat pengunjung membuka halaman login/daftar.
   Kode captcha dibuat & diverifikasi SERVER (bukan browser).
   Setelah lulus → tiket sekali-pakai dipakai untuk login/daftar.
   ============================================================ */
(function () {
    'use strict';

    function tiket() {
        try { return sessionStorage.getItem('dt_tiket_manusia') || ''; } catch (e) { return ''; }
    }
    function simpanTiket(t) {
        try { sessionStorage.setItem('dt_tiket_manusia', t); } catch (e) { /* abaikan */ }
    }
    // Dipakai halaman lain untuk melampirkan tiket ke permintaan
    window.dtTiket = tiket;

    var overlay = null, captchaId = '', lanjutSetelahLulus = null;

    function buatUi() {
        overlay = document.createElement('div');
        overlay.id = 'captcha-gerbang';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(8,10,20,.92);display:flex;align-items:center;justify-content:center;font-family:Poppins,Arial,sans-serif;';
        overlay.innerHTML =
            '<div style="background:#141824;border:1px solid #2a3050;border-radius:16px;padding:28px 26px;width:320px;max-width:92vw;color:#eef1ff;text-align:center;box-shadow:0 18px 60px rgba(0,0,0,.5);">' +
            '<div style="font-size:34px;">🤖🚫</div>' +
            '<h2 style="margin:8px 0 4px;font-size:19px;">Verifikasi Manusia</h2>' +
            '<p style="margin:0 0 14px;font-size:13px;color:#9aa3c0;">Ketik kode pada gambar untuk membuka halaman ini.</p>' +
            '<div id="captcha-gambar" style="min-height:70px;display:flex;align-items:center;justify-content:center;background:#f4f6ff;border-radius:10px;overflow:hidden;"></div>' +
            '<input id="captcha-jawab" maxlength="5" inputmode="text" autocomplete="off" placeholder="ketik 5 kode" ' +
            'style="width:100%;box-sizing:border-box;margin-top:12px;padding:10px 12px;font-size:18px;letter-spacing:6px;text-align:center;text-transform:uppercase;border-radius:10px;border:1px solid #3a4162;background:#0e1220;color:#fff;">' +
            '<button id="captcha-kirim" style="width:100%;margin-top:12px;padding:11px 0;border:0;border-radius:10px;background:linear-gradient(135deg,#6a3bff,#00c2ff);color:#fff;font-weight:700;font-size:15px;cursor:pointer;">✅ Verifikasi &amp; Lanjut</button>' +
            '<button id="captcha-refresh" style="width:100%;margin-top:8px;padding:8px 0;border:1px solid #3a4162;border-radius:10px;background:transparent;color:#9aa3c0;font-size:13px;cursor:pointer;">🔄 Ganti gambar</button>' +
            '<div id="captcha-pesan" style="margin-top:10px;font-size:13px;color:#ff9b9b;min-height:18px;"></div>' +
            '</div>';
        document.body.appendChild(overlay);
        document.getElementById('captcha-kirim').addEventListener('click', verifikasi);
        document.getElementById('captcha-refresh').addEventListener('click', function () { muat(); });
        document.getElementById('captcha-jawab').addEventListener('keydown', function (e) {
            if (e.key === 'Enter') verifikasi();
        });
    }

    function pesan(t) {
        var el = document.getElementById('captcha-pesan');
        if (el) el.textContent = t || '';
    }

    function muat() {
        pesan('');
        var kotak = document.getElementById('captcha-gambar');
        if (kotak) kotak.innerHTML = '<span style="color:#667;padding:24px;">memuat…</span>';
        fetch('/api/captcha-baru')
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (!d || !d.ok) { pesan('Gagal memuat verifikasi — muat ulang halaman.'); return; }
                captchaId = d.id;
                if (kotak) kotak.innerHTML = d.svg;
                var inp = document.getElementById('captcha-jawab');
                if (inp) inp.focus();
            })
            .catch(function () { pesan('Server tidak dapat dihubungi.'); });
    }

    function verifikasi() {
        var jawab = (document.getElementById('captcha-jawab').value || '').trim();
        if (jawab.length < 4) { pesan('Ketik kode pada gambar.'); return; }
        pesan('');
        fetch('/api/captcha-cek', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: captchaId, jawab: jawab })
        })
        .then(function (r) { return r.json(); })
        .then(function (d) {
            if (d && d.ok && d.tiket) {
                simpanTiket(d.tiket);
                overlay.style.display = 'none';
                if (lanjutSetelahLulus) { var cb = lanjutSetelahLulus; lanjutSetelahLulus = null; cb(); }
            } else {
                pesan((d && d.pesan) || 'Verifikasi gagal.');
                muat();
                var inp = document.getElementById('captcha-jawab');
                if (inp) inp.value = '';
            }
        })
        .catch(function () { pesan('Server tidak dapat dihubungi.'); });
    }

    // Dipakai halaman bila tiket ditolak server (kedaluwarsa/pakai-ulang)
    window.dtTampilkanCaptcha = function (lanjut) {
        lanjutSetelahLulus = lanjut || null;
        if (!overlay) buatUi();
        overlay.style.display = 'flex';
        muat();
    };

    document.addEventListener('DOMContentLoaded', function () {
        if (!tiket()) window.dtTampilkanCaptcha();
    });
})();
