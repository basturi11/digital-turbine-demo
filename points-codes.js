// ============================================================
// Utilitas Kode Top-Up Poin - Digital Turbine.com
// Dipakai bersama oleh: index.html (game) dan Admin/index.html
//
// Format kode: DT-XXXX-XXXX
//   XXXX pertama  = jumlah poin (basis 36)
//   XXXX kedua    = checksum rahasia (anti kode palsu)
// Tidak butuh server/database — kode divalidasi secara matematis.
// Ganti TOPUP_SECRET agar kode lama tidak berlaku lagi.
// ============================================================

const TOPUP_SECRET = 'DT2026';
const TOPUP_MAX = 999999;

function topupChecksum(amount) {
    let h = (amount * 7919 + 424243) >>> 0;
    const s = TOPUP_SECRET;
    for (let i = 0; i < s.length; i++) {
        h = ((h * 31) + s.charCodeAt(i)) >>> 0;
    }
    return h % 1679616; // 36^4
}

function topupToB36(n, len) {
    return n.toString(36).toUpperCase().padStart(len, '0');
}

// Membuat kode top-up untuk jumlah poin tertentu
function topupMakeCode(amount) {
    amount = Math.floor(amount);
    if (amount < 1 || amount > TOPUP_MAX) return null;
    return 'DT-' + topupToB36(amount, 4) + '-' + topupToB36(topupChecksum(amount), 4);
}

// Memvalidasi kode. Mengembalikan jumlah poin jika valid, null jika tidak.
function topupParseCode(code) {
    if (typeof code !== 'string') return null;
    const m = /^DT-([0-9A-Z]{4})-([0-9A-Z]{4})$/i.exec(code.trim());
    if (!m) return null;
    const amount = parseInt(m[1], 36);
    if (!amount || amount > TOPUP_MAX) return null;
    if (topupToB36(topupChecksum(amount), 4) !== m[2].toUpperCase()) return null;
    return amount;
}
