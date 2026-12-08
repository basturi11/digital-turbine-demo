/* ============================================================
   auth-guard.js — Penjaga halaman: hanya user yang sudah
   masuk/daftar yang bisa membuka halaman ini.
   Yang belum login → dialihkan ke login.html (dengan parameter
   ?arah= supaya setelah masuk dikembalikan ke halaman semula).
   ============================================================ */
(function () {
    'use strict';
    var sesi = null;
    try { sesi = JSON.parse(localStorage.getItem('dt_pemain') || 'null'); } catch (e) { sesi = null; }
    var sah = sesi && (sesi.nama || sesi.username);
    if (!sah) {
        var halaman = (location.pathname.split('/').pop() || 'index.html');
        location.replace('login.html?arah=' + encodeURIComponent(halaman));
    }
})();
