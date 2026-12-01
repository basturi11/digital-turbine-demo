// Penangkap error tampilan — menampilkan error JS & kegagalan muat file di layar
window.addEventListener('error', function(e) {
    var pesan;
    if (e.target && (e.target.src || e.target.href)) {
        pesan = 'Gagal memuat file: ' + (e.target.src || e.target.href).split('/').pop();
    } else {
        pesan = 'Error kode: ' + (e.message || e.type) +
            ' @ ' + (e.filename || '?').split('/').pop() + ':' + (e.lineno || '?');
    }
    var b = document.createElement('div');
    b.style.cssText = 'position:fixed;bottom:10px;left:10px;right:10px;z-index:99999;' +
        'background:#dc3545;color:#fff;padding:10px 14px;border-radius:10px;' +
        'font:12px Consolas,monospace;margin-bottom:6px;';
    b.textContent = '⚠️ ' + pesan;
    document.body.appendChild(b);
}, true);
