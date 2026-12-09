// ============================================================
// Sistem Bahasa — Digital Turbine.ink
// 16 negara. Prioritas: Indonesia, Inggris, China, Thailand,
// India (Hindi), Malaysia. Kunci disimpan di localStorage
// ('dt_bahasa'). Default: Indonesia.
// Dipakai bersama index.html (halaman survey) + script.js.
// ============================================================

var I18N = {

id: {
    dash_aktif: "Survey Aktif", dash_user: "Total User", dash_survey: "Total Survey", dash_luncur: "User Diluncurkan", dash_tukar: "Poin Ditukarkan", dash_keterangan: "🟢 Diluncurkan = akses survey aktif · ⚪ Menunggu = belum diluncurkan · 🧊 dibekukan tidak dihitung di sini.", dash_aktivitas: "Aktivitas Terbaru",
    halo: "Halo,", keluar: "Keluar",
    saldo_poin: "Saldo Poin:", beruntun: "Beruntun:", tingkatan: "Tingkatan:",
    riwayat_judul: "Riwayat Pengerjaan",
    riwayat_kosong: "Belum ada pengerjaan — mulai survey untuk mengisi riwayat.",
    riwayat_misi: "Misi Selesai 🎉 ({a}/{b})",
    topup_ph: "Masukkan kode top-up (DT-XXXX-XXXX)", tukar_poin: "Tukar Poin",
    pilih_tingkatan: "🏆 Pilih Tingkatan Panelismu",
    tier_sub: "Tingkatan panelis tinggi = penyelesaian lebih banyak & lebih sulit, tapi bonus poin lebih besar.",
    tier_warn: "⚠️ Setelah misi dimulai, tingkatan panelismu terkunci sampai misi selesai.",
    bonus: "+{x}% poin", penyelesaian: "penyelesaian",
    hint: "Gambar ini muncul untukmu — siap main?",
    btn_survey: "Survey", memproses: "Memproses...", pilih_dulu: "Pilih Tingkatan Dulu",
    msg_ok: "Hebat! Penyelesaian berhasil!", msg_no: "Belum berhasil kali ini. Coba lagi!",
    status_misi: " — Penyelesaian {a}/{b} • Bonus +{x}% poin",
    selesai_judul: "🎉 Misi Selesai!",
    sum_tier: "Tingkatan Panelis", sum_jml: "Jumlah penyelesaian", sum_ok: "Berhasil diselesaikan",
    btn_baru: "🏆 Pilih Tingkatan Lagi",
    msg_saldo: "Saldo poin tidak cukup — survey ini butuh {x} poin. Tukar kode top-up dulu!",
    msg_keuntungan: "Keuntungan +{x} poin (bonus {b}%)",
    otp_email: "📧 OTP Email",
    otp_hp: "📱 OTP Nomor HP",
    nav_dashboard: "Dashboard",
    nav_images: "Kelola Survey",
    nav_settings: "Pengaturan",
    nav_topup: "Top-Up Poin",
    nav_users: "Manajemen User",
    nav_livechat: "💬 Livechat",
    nav_logs: "📜 Log",
    nav_roles: "⚙️ Pengaturan Role"
},

en: {
    dash_aktif: "Active Surveys", dash_user: "Total Users", dash_survey: "Total Surveys", dash_luncur: "User Launched", dash_tukar: "Points Exchanged", dash_keterangan: "🟢 Launched = active survey access · ⚪ Waiting = not yet launched · 🧊 Frozen is not counted here.", dash_aktivitas: "Recent Activities",
    halo: "Hello,", keluar: "Log out",
    saldo_poin: "Points:", beruntun: "Streak:", tingkatan: "Tier:",
    riwayat_judul: "Work History",
    riwayat_kosong: "No history yet — start a survey to fill your history.",
    riwayat_misi: "Mission Complete 🎉 ({a}/{b})",
    topup_ph: "Enter top-up code (DT-XXXX-XXXX)", tukar_poin: "Redeem",
    pilih_tingkatan: "🏆 Choose Your Panelist Tier",
    tier_sub: "Higher tier = more tasks & harder, but a bigger point bonus.",
    tier_warn: "⚠️ Once a mission starts, your tier is locked until it is finished.",
    bonus: "+{x}% points", penyelesaian: "tasks",
    hint: "Here is your survey — ready to go?",
    btn_survey: "Survey", memproses: "Processing...", pilih_dulu: "Choose a Tier First",
    msg_ok: "Great! Task completed!", msg_no: "Not this time. Try again!",
    status_misi: " — Task {a}/{b} • Bonus +{x}% points",
    selesai_judul: "🎉 Mission Complete!",
    sum_tier: "Panelist Tier", sum_jml: "Total tasks", sum_ok: "Successfully completed",
    btn_baru: "🏆 Choose a Tier Again",
    msg_saldo: "Not enough points — this survey needs {x} points. Redeem a top-up code first!",
    msg_keuntungan: "Profit +{x} points ({b}% bonus)",
    otp_email: "📧 Email OTP",
    otp_hp: "📱 Phone OTP",
    nav_dashboard: "Dashboard",
    nav_images: "Manage Surveys",
    nav_settings: "Settings",
    nav_topup: "Point Top-Up",
    nav_users: "User Management",
    nav_livechat: "💬 Live Chat",
    nav_logs: "📜 Logs",
    nav_roles: "⚙️ Role Settings"
},

zh: {
    dash_aktif: "进行中的调查", dash_user: "用户总数", dash_survey: "调查总数", dash_luncur: "已启动用户", dash_tukar: "已兑换积分", dash_keterangan: "🟢 已启动 = 调查访问已激活 · ⚪ 等待中 = 尚未启动 · 🧊 已冻结的不计入此处。", dash_aktivitas: "最新动态",
    halo: "你好，", keluar: "退出",
    saldo_poin: "积分：", beruntun: "连胜：", tingkatan: "等级：",
    riwayat_judul: "工作记录",
    riwayat_kosong: "暂无记录 — 开始调查以填写记录。",
    riwayat_misi: "任务完成 🎉 ({a}/{b})",
    topup_ph: "输入充值码 (DT-XXXX-XXXX)", tukar_poin: "兑换",
    pilih_tingkatan: "🏆 选择您的调查员等级",
    tier_sub: "等级越高 = 任务越多、难度越大，但积分奖励也更高。",
    tier_warn: "⚠️ 任务开始后，等级将锁定直到完成。",
    bonus: "+{x}% 积分", penyelesaian: "个任务",
    hint: "这是您的调查 — 准备好了吗？",
    btn_survey: "调查", memproses: "处理中...", pilih_dulu: "请先选择等级",
    msg_ok: "太棒了！任务完成！", msg_no: "这次还没成功，再试试！",
    status_misi: " — 任务 {a}/{b} • 奖励 +{x}% 积分",
    selesai_judul: "🎉 任务完成！",
    sum_tier: "调查员等级", sum_jml: "任务总数", sum_ok: "成功完成",
    btn_baru: "🏆 再次选择等级",
    msg_saldo: "积分不足 — 此调查需要 {x} 积分。请先兑换充值码！",
    msg_keuntungan: "收益 +{x} 积分（奖励 {b}%）",
    otp_email: "📧 邮箱验证码",
    otp_hp: "📱 手机验证码",
    nav_dashboard: "仪表盘",
    nav_images: "管理调查",
    nav_settings: "设置",
    nav_topup: "积分充值",
    nav_users: "用户管理",
    nav_livechat: "💬 在线客服",
    nav_logs: "📜 日志",
    nav_roles: "⚙️ 角色设置"
},

th: {
    dash_aktif: "แบบสำรวจที่ใช้งานอยู่", dash_user: "ผู้ใช้ทั้งหมด", dash_survey: "แบบสำรวจทั้งหมด", dash_luncur: "ผู้ใช้ที่เปิดใช้งาน", dash_tukar: "คะแนนที่แลกแล้ว", dash_keterangan: "🟢 เปิดใช้งาน = สิทธิ์ทำแบบสำรวจ · ⚪ รออยู่ = ยังไม่เปิดใช้ · 🧊 ระงับแล้วไม่นับที่นี่", dash_aktivitas: "กิจกรรมล่าสุด",
    halo: "สวัสดี,", keluar: "ออกจากระบบ",
    saldo_poin: "พอยต์:", beruntun: "ต่อเนื่อง:", tingkatan: "ระดับ:",
    riwayat_judul: "ประวัติการทำงาน",
    riwayat_kosong: "ยังไม่มีประวัติ — เริ่มแบบสำรวจเพื่อเติมประวัติ",
    riwayat_misi: "ภารกิจสำเร็จ 🎉 ({a}/{b})",
    topup_ph: "ใส่โค้ดเติมพอยต์ (DT-XXXX-XXXX)", tukar_poin: "แลกพอยต์",
    pilih_tingkatan: "🏆 เลือกระดับผู้สำรวจของคุณ",
    tier_sub: "ระดับสูง = งานมากขึ้นและยากขึ้น แต่โบนัสพอยต์มากขึ้น",
    tier_warn: "⚠️ เมื่อเริ่มภารกิจ ระดับจะถูกล็อกจนกว่าจะเสร็จ",
    bonus: "+{x}% พอยต์", penyelesaian: "งาน",
    hint: "แบบสำรวจมาแล้ว — พร้อมไหม?",
    btn_survey: "แบบสำรวจ", memproses: "กำลังประมวลผล...", pilih_dulu: "เลือกระดับก่อน",
    msg_ok: "เยี่ยม! ทำสำเร็จแล้ว!", msg_no: "ครั้งนี้ยังไม่สำเร็จ ลองอีกครั้ง!",
    status_misi: " — ภารกิจ {a}/{b} • โบนัส +{x}% พอยต์",
    selesai_judul: "🎉 ภารกิจสำเร็จ!",
    sum_tier: "ระดับผู้สำรวจ", sum_jml: "จำนวนงาน", sum_ok: "สำเร็จแล้ว",
    btn_baru: "🏆 เลือกระดับอีกครั้ง",
    msg_saldo: "พอยต์ไม่พอ — แบบสำรวจนี้ต้องใช้ {x} พอยต์ แลกโค้ดเติมพอยต์ก่อนนะ!",
    msg_keuntungan: "กำไร +{x} พอยต์ (โบนัส {b}%)",
    otp_email: "📧 OTP อีเมล",
    otp_hp: "📱 OTP โทรศัพท์",
    nav_dashboard: "แดชบอร์ด",
    nav_images: "จัดการแบบสำรวจ",
    nav_settings: "การตั้งค่า",
    nav_topup: "เติมพอยต์",
    nav_users: "จัดการผู้ใช้",
    nav_livechat: "💬 แชทสด",
    nav_logs: "📜 บันทึก",
    nav_roles: "⚙️ ตั้งค่าสิทธิ์"
},

hi: {
    dash_aktif: "सक्रिय सर्वे", dash_user: "कुल उपयोगकर्ता", dash_survey: "कुल सर्वे", dash_luncur: "उपयोगकर्ता लॉन्च किए", dash_tukar: "पॉइंट बदले गए", dash_keterangan: "🟢 लॉन्च = सक्रिय सर्वे एक्सेस · ⚪ प्रतीक्षा = अभी लॉन्च नहीं · 🧊 फ्रीज़ यहाँ नहीं गिना जाता।", dash_aktivitas: "हाल की गतिविधियाँ",
    halo: "नमस्ते,", keluar: "लॉग आउट",
    saldo_poin: "पॉइंट:", beruntun: "स्ट्रीक:", tingkatan: "स्तर:",
    riwayat_judul: "कार्य इतिहास",
    riwayat_kosong: "अभी कोई इतिहास नहीं — सर्वेक्षण शुरू करें।",
    riwayat_misi: "मिशन पूरा 🎉 ({a}/{b})",
    topup_ph: "टॉप-अप कोड डालें (DT-XXXX-XXXX)", tukar_poin: "रिडीम",
    pilih_tingkatan: "🏆 अपना पैनलिस्ट स्तर चुनें",
    tier_sub: "उच्च स्तर = अधिक कार्य और कठिनाई, लेकिन बड़ा पॉइंट बोनस।",
    tier_warn: "⚠️ मिशन शुरू होने के बाद, स्तर पूरा होने तक लॉक रहता है।",
    bonus: "+{x}% पॉइंट", penyelesaian: "कार्य",
    hint: "आपका सर्वेक्षण तैयार है — शुरू करें?",
    btn_survey: "सर्वेक्षण", memproses: "प्रोसेसिंग...", pilih_dulu: "पहले स्तर चुनें",
    msg_ok: "शाबाश! कार्य पूरा हुआ!", msg_no: "इस बार सफल नहीं। फिर कोशिश करें!",
    status_misi: " — कार्य {a}/{b} • बोनस +{x}% पॉइंट",
    selesai_judul: "🎉 मिशन पूरा!",
    sum_tier: "पैनलिस्ट स्तर", sum_jml: "कुल कार्य", sum_ok: "सफलतापूर्वक पूर्ण",
    btn_baru: "🏆 फिर से स्तर चुनें",
    msg_saldo: "पॉइंट कम हैं — इस सर्वेक्षण के लिए {x} पॉइंट चाहिए। पहले टॉप-अप कोड रिडीम करें!",
    msg_keuntungan: "लाभ +{x} पॉइंट ({b}% बोनस)",
    otp_email: "📧 ईमेल OTP",
    otp_hp: "📱 फ़ोन OTP",
    nav_dashboard: "डैशबोर्ड",
    nav_images: "सर्वेक्षण प्रबंधन",
    nav_settings: "सेटिंग्स",
    nav_topup: "पॉइंट टॉप-अप",
    nav_users: "उपयोगकर्ता प्रबंधन",
    nav_livechat: "💬 लाइव चैट",
    nav_logs: "📜 लॉग",
    nav_roles: "⚙️ भूमिका सेटिंग"
},

ms: {
    dash_aktif: "Survei Aktif", dash_user: "Jumlah Pengguna", dash_survey: "Jumlah Survei", dash_luncur: "Pengguna Dilancarkan", dash_tukar: "Mata Ganjaran Ditukar", dash_keterangan: "🟢 Dilancarkan = akses survei aktif · ⚪ Menunggu = belum dilancarkan · 🧊 Dibekukan tidak dikira di sini.", dash_aktivitas: "Aktiviti Terkini",
    halo: "Hai,", keluar: "Log keluar",
    saldo_poin: "Mata:", beruntun: "Rentetan:", tingkatan: "Aras:",
    riwayat_judul: "Sejarah Kerja",
    riwayat_kosong: "Tiada sejarah lagi — mula tinjauan untuk mengisi sejarah.",
    riwayat_misi: "Misi Selesai 🎉 ({a}/{b})",
    topup_ph: "Masukkan kod top-up (DT-XXXX-XXXX)", tukar_poin: "Tebus",
    pilih_tingkatan: "🏆 Pilih Aras Panelis Anda",
    tier_sub: "Aras tinggi = lebih banyak tugasan & lebih sukar, tetapi bonus mata lebih besar.",
    tier_warn: "⚠️ Selepas misi bermula, aras anda terkunci sehingga selesai.",
    bonus: "+{x}% mata", penyelesaian: "tugasan",
    hint: "Tinjauan anda sudah sedia — sedia untuk mula?",
    btn_survey: "Tinjauan", memproses: "Memproses...", pilih_dulu: "Pilih aras dahulu",
    msg_ok: "Hebat! Tugasan berjaya!", msg_no: "Kali ini belum berjaya. Cuba lagi!",
    status_misi: " — Tugasan {a}/{b} • Bonus +{x}% mata",
    selesai_judul: "🎉 Misi Selesai!",
    sum_tier: "Aras Panelis", sum_jml: "Jumlah tugasan", sum_ok: "Berjaya diselesaikan",
    btn_baru: "🏆 Pilih Aras Lagi",
    msg_saldo: "Mata tidak cukup — tinjauan ini perlukan {x} mata. Tebus kod top-up dulu!",
    msg_keuntungan: "Untung +{x} mata (bonus {b}%)",
    otp_email: "📧 OTP E-mel",
    otp_hp: "📱 OTP Telefon",
    nav_dashboard: "Papan Pemuka",
    nav_images: "Urus Tinjauan",
    nav_settings: "Tetapan",
    nav_topup: "Top-Up Mata",
    nav_users: "Pengurusan Pengguna",
    nav_livechat: "💬 Live Chat",
    nav_logs: "📜 Log",
    nav_roles: "⚙️ Tetapan Peranan"
},

ja: {
    dash_aktif: "アクティブな調査", dash_user: "ユーザー総数", dash_survey: "調査総数", dash_luncur: "起動済みユーザー", dash_tukar: "交換済みポイント", dash_keterangan: "🟢 起動済み＝調査アクセス有効 · ⚪ 待機中＝未起動 · 🧊 凍結中はここに数えません", dash_aktivitas: "最新のアクティビティ",
    halo: "こんにちは、", keluar: "ログアウト",
    saldo_poin: "ポイント:", beruntun: "連続:", tingkatan: "ランク:",
    riwayat_judul: "作業履歴",
    riwayat_kosong: "履歴はまだありません — アンケートを始めましょう。",
    riwayat_misi: "ミッション完了 🎉 ({a}/{b})",
    topup_ph: "チャージコードを入力 (DT-XXXX-XXXX)", tukar_poin: "交換",
    pilih_tingkatan: "🏆 ランクを選択してください",
    tier_sub: "高いランクほどタスクが多く難しくなりますが、ボーナスも大きくなります。",
    tier_warn: "⚠️ ミッション開始後、完了までランクはロックされます。",
    bonus: "+{x}% ポイント", penyelesaian: "タスク",
    hint: "アンケートです — 準備いいですか？",
    btn_survey: "アンケート", memproses: "処理中...", pilih_dulu: "先にランクを選択",
    msg_ok: "すごい！タスク完了！", msg_no: "今回は不成功。もう一度！",
    status_misi: " — タスク {a}/{b} • ボーナス +{x}% ポイント",
    selesai_judul: "🎉 ミッション完了！",
    sum_tier: "パネリストランク", sum_jml: "タスク数", sum_ok: "成功完了",
    btn_baru: "🏆 ランクを再度選択",
    msg_saldo: "ポイントが足りません — このアンケートには{x}ポイント必要です。チャージコードを交換してください！",
    msg_keuntungan: "利益 +{x}ポイント（ボーナス {b}%）",
    otp_email: "📧 メールOTP",
    otp_hp: "📱 電話OTP",
    nav_dashboard: "ダッシュボード",
    nav_images: "アンケート管理",
    nav_settings: "設定",
    nav_topup: "ポイントチャージ",
    nav_users: "ユーザー管理",
    nav_livechat: "💬 ライブチャット",
    nav_logs: "📜 ログ",
    nav_roles: "⚙️ ロール設定"
},

ko: {
    dash_aktif: "활성 설문", dash_user: "총 사용자", dash_survey: "총 설문", dash_luncur: "실행된 사용자", dash_tukar: "교환된 포인트", dash_keterangan: "🟢 실행됨 = 설문 접근 활성 · ⚪ 대기 = 아직 미실행 · 🧊 동결은 여기에 포함되지 않습니다.", dash_aktivitas: "최근 활동",
    halo: "안녕하세요,", keluar: "로그아웃",
    saldo_poin: "포인트:", beruntun: "연속:", tingkatan: "등급:",
    riwayat_judul: "작업 기록",
    riwayat_kosong: "기록이 없습니다 — 설문을 시작해 기록을 채우세요.",
    riwayat_misi: "미션 완료 🎉 ({a}/{b})",
    topup_ph: "충전 코드 입력 (DT-XXXX-XXXX)", tukar_poin: "교환",
    pilih_tingkatan: "🏆 패널리스트 등급을 선택하세요",
    tier_sub: "높은 등급 = 더 많고 어려운 작업, 하지만 더 큰 포인트 보너스.",
    tier_warn: "⚠️ 미션 시작 후 완료될 때까지 등급이 잠깁니다.",
    bonus: "+{x}% 포인트", penyelesaian: "작업",
    hint: "설문이 준비되었습니다 — 시작할까요?",
    btn_survey: "설문", memproses: "처리 중...", pilih_dulu: "먼저 등급을 선택하세요",
    msg_ok: "훌륭해요! 작업 완료!", msg_no: "이번엔 실패했어요. 다시 도전!",
    status_misi: " — 작업 {a}/{b} • 보너스 +{x}% 포인트",
    selesai_judul: "🎉 미션 완료!",
    sum_tier: "패널리스트 등급", sum_jml: "총 작업 수", sum_ok: "성공적으로 완료",
    btn_baru: "🏆 등급 다시 선택",
    msg_saldo: "포인트가 부족합니다 — 이 설문에는 {x}포인트가 필요합니다. 충전 코드를 먼저 교환하세요!",
    msg_keuntungan: "수익 +{x}포인트 (보너스 {b}%)",
    otp_email: "📧 이메일 OTP",
    otp_hp: "📱 휴대폰 OTP",
    nav_dashboard: "대시보드",
    nav_images: "설문 관리",
    nav_settings: "설정",
    nav_topup: "포인트 충전",
    nav_users: "사용자 관리",
    nav_livechat: "💬 라이브 채팅",
    nav_logs: "📜 로그",
    nav_roles: "⚙️ 등급 설정"
},

vi: {
    dash_aktif: "Khảo sát đang chạy", dash_user: "Tổng người dùng", dash_survey: "Tổng khảo sát", dash_luncur: "Người dùng đã khởi chạy", dash_tukar: "Điểm đã đổi", dash_keterangan: "🟢 Đã khởi chạy = quyền làm khảo sát · ⚪ Chờ = chưa khởi chạy · 🧊 Đóng băng không tính ở đây.", dash_aktivitas: "Hoạt động gần đây",
    halo: "Xin chào,", keluar: "Đăng xuất",
    saldo_poin: "Điểm:", beruntun: "Chuỗi:", tingkatan: "Cấp độ:",
    riwayat_judul: "Lịch sử công việc",
    riwayat_kosong: "Chưa có lịch sử — bắt đầu khảo sát để tạo lịch sử.",
    riwayat_misi: "Nhiệm vụ hoàn thành 🎉 ({a}/{b})",
    topup_ph: "Nhập mã nạp điểm (DT-XXXX-XXXX)", tukar_poin: "Đổi điểm",
    pilih_tingkatan: "🏆 Chọn cấp độ người khảo sát",
    tier_sub: "Cấp cao hơn = nhiều việc hơn & khó hơn, nhưng thưởng điểm lớn hơn.",
    tier_warn: "⚠️ Sau khi bắt đầu nhiệm vụ, cấp độ bị khóa cho đến khi hoàn thành.",
    bonus: "+{x}% điểm", penyelesaian: "công việc",
    hint: "Khảo sát của bạn đã sẵn sàng — bắt đầu chứ?",
    btn_survey: "Khảo sát", memproses: "Đang xử lý...", pilih_dulu: "Chọn cấp độ trước",
    msg_ok: "Tuyệt vời! Hoàn thành công việc!", msg_no: "Lần này chưa thành công. Thử lại nhé!",
    status_misi: " — Công việc {a}/{b} • Thưởng +{x}% điểm",
    selesai_judul: "🎉 Nhiệm vụ hoàn thành!",
    sum_tier: "Cấp độ người khảo sát", sum_jml: "Tổng số công việc", sum_ok: "Hoàn thành thành công",
    btn_baru: "🏆 Chọn cấp độ lại",
    msg_saldo: "Không đủ điểm — khảo sát này cần {x} điểm. Hãy đổi mã nạp điểm trước!",
    msg_keuntungan: "Lợi nhuận +{x} điểm (thưởng {b}%)",
    otp_email: "📧 OTP email",
    otp_hp: "📱 OTP điện thoại",
    nav_dashboard: "Bảng điều khiển",
    nav_images: "Quản lý khảo sát",
    nav_settings: "Cài đặt",
    nav_topup: "Nạp điểm",
    nav_users: "Quản lý người dùng",
    nav_livechat: "💬 Trò chuyện trực tiếp",
    nav_logs: "📜 Nhật ký",
    nav_roles: "⚙️ Cài đặt vai trò"
},

tl: {
    dash_aktif: "Mga Aktibong Survey", dash_user: "Kabuuang Gumagamit", dash_survey: "Kabuuang Survey", dash_luncur: "Inilunsad na Gumagamit", dash_tukar: "Naisamang Puntos", dash_keterangan: "🟢 Inilunsad = aktibong access sa survey · ⚪ Naghihintay = hindi pa inilunsad · 🧊 Naka-freeze ay hindi binibilang dito.", dash_aktivitas: "Pinakabagong Aktibidad",
    halo: "Kumusta,", keluar: "Mag-log out",
    saldo_poin: "Puntos:", beruntun: "Sunod-sunod:", tingkatan: "Antas:",
    riwayat_judul: "Kasaysayan ng Gawain",
    riwayat_kosong: "Wala pang kasaysayan — magsimula ng survey.",
    riwayat_misi: "Misyon tapos 🎉 ({a}/{b})",
    topup_ph: "Ilagay ang top-up code (DT-XXXX-XXXX)", tukar_poin: "I-redeem",
    pilih_tingkatan: "🏆 Piliin ang Antas ng Panelist",
    tier_sub: "Mas mataas na antas = mas marami at mas mahirap na gawain, pero mas malaking bonus.",
    tier_warn: "⚠️ Kapag nagsimula ang misyon, naka-lock ang antas hanggang matapos.",
    bonus: "+{x}% puntos", penyelesaian: "gawain",
    hint: "Narito ang survey — ready ka na?",
    btn_survey: "Survey", memproses: "Pinoproseso...", pilih_dulu: "Pumili muna ng antas",
    msg_ok: "Galing! Natapos ang gawain!", msg_no: "Hindi pa successful ngayon. Subukan muli!",
    status_misi: " — Gawain {a}/{b} • Bonus +{x}% puntos",
    selesai_judul: "🎉 Tapos na ang misyon!",
    sum_tier: "Antas ng Panelist", sum_jml: "Kabuuang gawain", sum_ok: "Matagumpay na natapos",
    btn_baru: "🏆 Pumili ng antas muli",
    msg_saldo: "Kulang ang puntos — kailangan ng survey na ito ng {x} puntos. Mag-redeem muna ng top-up code!",
    msg_keuntungan: "Tubo +{x} puntos (bonus na {b}%)",
    otp_email: "📧 Email OTP",
    otp_hp: "📱 Phone OTP",
    nav_dashboard: "Dashboard",
    nav_images: "Pamahalaan ang Survey",
    nav_settings: "Mga Setting",
    nav_topup: "Top-Up ng Puntos",
    nav_users: "Pamamahala ng Gumagamit",
    nav_livechat: "💬 Live Chat",
    nav_logs: "📜 Log",
    nav_roles: "⚙️ Setting ng Role"
},

es: {
    dash_aktif: "Encuestas activas", dash_user: "Usuarios totales", dash_survey: "Encuestas totales", dash_luncur: "Usuarios lanzados", dash_tukar: "Puntos canjeados", dash_keterangan: "🟢 Lanzado = acceso activo a encuestas · ⚪ En espera = aún no lanzado · 🧊 Congelado no cuenta aquí.", dash_aktivitas: "Actividad reciente",
    halo: "Hola,", keluar: "Cerrar sesión",
    saldo_poin: "Puntos:", beruntun: "Racha:", tingkatan: "Nivel:",
    riwayat_judul: "Historial de trabajo",
    riwayat_kosong: "Aún no hay historial — inicia una encuesta.",
    riwayat_misi: "Misión completada 🎉 ({a}/{b})",
    topup_ph: "Introduce el código de recarga (DT-XXXX-XXXX)", tukar_poin: "Canjear",
    pilih_tingkatan: "🏆 Elige tu nivel de panelista",
    tier_sub: "Nivel alto = más tareas y más difíciles, pero mayor bonus de puntos.",
    tier_warn: "⚠️ Al iniciar una misión, tu nivel se bloquea hasta terminarla.",
    bonus: "+{x}% puntos", penyelesaian: "tareas",
    hint: "Aquí está tu encuesta — ¿listo?",
    btn_survey: "Encuesta", memproses: "Procesando...", pilih_dulu: "Elige un nivel primero",
    msg_ok: "¡Genial! ¡Tarea completada!", msg_no: "Esta vez no se logró. ¡Inténtalo de nuevo!",
    status_misi: " — Tarea {a}/{b} • Bonus +{x}% puntos",
    selesai_judul: "🎉 ¡Misión completada!",
    sum_tier: "Nivel de panelista", sum_jml: "Total de tareas", sum_ok: "Completadas con éxito",
    btn_baru: "🏆 Elegir nivel otra vez",
    msg_saldo: "Puntos insuficientes — esta encuesta necesita {x} puntos. Canjea un código de recarga primero.",
    msg_keuntungan: "Ganancia +{x} puntos (bonus del {b}%)",
    otp_email: "📧 OTP por correo",
    otp_hp: "📱 OTP por teléfono",
    nav_dashboard: "Panel",
    nav_images: "Gestionar encuestas",
    nav_settings: "Ajustes",
    nav_topup: "Recarga de puntos",
    nav_users: "Gestión de usuarios",
    nav_livechat: "💬 Chat en vivo",
    nav_logs: "📜 Registros",
    nav_roles: "⚙️ Ajustes de roles"
},

pt: {
    dash_aktif: "Pesquisas ativas", dash_user: "Total de usuários", dash_survey: "Total de pesquisas", dash_luncur: "Usuários lançados", dash_tukar: "Pontos trocados", dash_keterangan: "🟢 Lançado = acesso ativo às pesquisas · ⚪ Aguardando = ainda não lançado · 🧊 Congelado não conta aqui.", dash_aktivitas: "Atividades recentes",
    halo: "Olá,", keluar: "Sair",
    saldo_poin: "Pontos:", beruntun: "Sequência:", tingkatan: "Nível:",
    riwayat_judul: "Histórico de trabalho",
    riwayat_kosong: "Ainda sem histórico — comece uma pesquisa.",
    riwayat_misi: "Missão concluída 🎉 ({a}/{b})",
    topup_ph: "Digite o código de recarga (DT-XXXX-XXXX)", tukar_poin: "Resgatar",
    pilih_tingkatan: "🏆 Escolha seu nível de painelista",
    tier_sub: "Nível alto = mais tarefas e mais difíceis, mas bônus maior de pontos.",
    tier_warn: "⚠️ Ao iniciar uma missão, seu nível fica travado até concluí-la.",
    bonus: "+{x}% pontos", penyelesaian: "tarefas",
    hint: "Aqui está sua pesquisa — pronto para começar?",
    btn_survey: "Pesquisa", memproses: "Processando...", pilih_dulu: "Escolha um nível primeiro",
    msg_ok: "Muito bem! Tarefa concluída!", msg_no: "Desta vez não deu. Tente novamente!",
    status_misi: " — Tarefa {a}/{b} • Bônus +{x}% pontos",
    selesai_judul: "🎉 Missão concluída!",
    sum_tier: "Nível de painelista", sum_jml: "Total de tarefas", sum_ok: "Concluídas com sucesso",
    btn_baru: "🏆 Escolher nível novamente",
    msg_saldo: "Pontos insuficientes — esta pesquisa precisa de {x} pontos. Resgate um código de recarga primeiro.",
    msg_keuntungan: "Lucro +{x} pontos (bônus de {b}%)",
    otp_email: "📧 OTP por e-mail",
    otp_hp: "📱 OTP por telefone",
    nav_dashboard: "Painel",
    nav_images: "Gerenciar pesquisas",
    nav_settings: "Configurações",
    nav_topup: "Recarga de pontos",
    nav_users: "Gestão de usuários",
    nav_livechat: "💬 Chat ao vivo",
    nav_logs: "📜 Registros",
    nav_roles: "⚙️ Configurações de funções"
},

fr: {
    dash_aktif: "Sondages actifs", dash_user: "Utilisateurs totaux", dash_survey: "Sondages totaux", dash_luncur: "Utilisateurs lancés", dash_tukar: "Points échangés", dash_keterangan: "🟢 Lancé = accès sondage actif · ⚪ En attente = pas encore lancé · 🧊 Gelé n'est pas compté ici.", dash_aktivitas: "Activités récentes",
    halo: "Bonjour,", keluar: "Se déconnecter",
    saldo_poin: "Points :", beruntun: "Série :", tingkatan: "Niveau :",
    riwayat_judul: "Historique du travail",
    riwayat_kosong: "Pas encore d'historique — commencez un sondage.",
    riwayat_misi: "Mission terminée 🎉 ({a}/{b})",
    topup_ph: "Entrez le code de recharge (DT-XXXX-XXXX)", tukar_poin: "Échanger",
    pilih_tingkatan: "🏆 Choisissez votre niveau de panéliste",
    tier_sub: "Niveau élevé = plus de tâches et plus difficile, mais bonus de points plus important.",
    tier_warn: "⚠️ Une fois la mission lancée, votre niveau est verrouillé jusqu'à la fin.",
    bonus: "+{x}% points", penyelesaian: "tâches",
    hint: "Voici votre sondage — prêt(e) ?",
    btn_survey: "Sondage", memproses: "Traitement...", pilih_dulu: "Choisissez d'abord un niveau",
    msg_ok: "Bravo ! Tâche réussie !", msg_no: "Pas réussi cette fois. Réessayez !",
    status_misi: " — Tâche {a}/{b} • Bonus +{x}% points",
    selesai_judul: "🎉 Mission terminée !",
    sum_tier: "Niveau de panéliste", sum_jml: "Total des tâches", sum_ok: "Réussies avec succès",
    btn_baru: "🏆 Choisir un niveau à nouveau",
    msg_saldo: "Points insuffisants — ce sondage nécessite {x} points. Échangez d'abord un code de recharge.",
    msg_keuntungan: "Profit +{x} points (bonus de {b}%)",
    otp_email: "📧 OTP par e-mail",
    otp_hp: "📱 OTP par téléphone",
    nav_dashboard: "Tableau de bord",
    nav_images: "Gérer les sondages",
    nav_settings: "Paramètres",
    nav_topup: "Recharge de points",
    nav_users: "Gestion des utilisateurs",
    nav_livechat: "💬 Chat en direct",
    nav_logs: "📜 Journaux",
    nav_roles: "⚙️ Paramètres des rôles"
},

de: {
    dash_aktif: "Aktive Umfragen", dash_user: "Gesamtnutzer", dash_survey: "Umfragen gesamt", dash_luncur: "Gestartete Nutzer", dash_tukar: "Eingetauschte Punkte", dash_keterangan: "🟢 Gestartet = aktiver Umfragezugang · ⚪ Wartend = noch nicht gestartet · 🧊 Eingefroren zählt hier nicht.", dash_aktivitas: "Neueste Aktivitäten",
    halo: "Hallo,", keluar: "Abmelden",
    saldo_poin: "Punkte:", beruntun: "Serie:", tingkatan: "Stufe:",
    riwayat_judul: "Arbeitsverlauf",
    riwayat_kosong: "Noch kein Verlauf — starte eine Umfrage.",
    riwayat_misi: "Mission abgeschlossen 🎉 ({a}/{b})",
    topup_ph: "Top-Up-Code eingeben (DT-XXXX-XXXX)", tukar_poin: "Einlösen",
    pilih_tingkatan: "🏆 Wähle deine Panelisten-Stufe",
    tier_sub: "Höhere Stufe = mehr Aufgaben & schwieriger, aber größerer Punktebonus.",
    tier_warn: "⚠️ Nach Missionsstart ist deine Stufe bis zum Abschluss gesperrt.",
    bonus: "+{x}% Punkte", penyelesaian: "Aufgaben",
    hint: "Hier ist deine Umfrage — bereit?",
    btn_survey: "Umfrage", memproses: "Wird verarbeitet...", pilih_dulu: "Zuerst Stufe wählen",
    msg_ok: "Super! Aufgabe geschafft!", msg_no: "Diesmal nicht geklappt. Versuch es nochmal!",
    status_misi: " — Aufgabe {a}/{b} • Bonus +{x}% Punkte",
    selesai_judul: "🎉 Mission abgeschlossen!",
    sum_tier: "Panelisten-Stufe", sum_jml: "Aufgaben gesamt", sum_ok: "Erfolgreich abgeschlossen",
    btn_baru: "🏆 Stufe erneut wählen",
    msg_saldo: "Nicht genug Punkte — diese Umfrage braucht {x} Punkte. Löse zuerst einen Top-Up-Code ein.",
    msg_keuntungan: "Gewinn +{x} Punkte ({b}% Bonus)",
    otp_email: "📧 E-Mail-OTP",
    otp_hp: "📱 Telefon-OTP",
    nav_dashboard: "Übersicht",
    nav_images: "Umfragen verwalten",
    nav_settings: "Einstellungen",
    nav_topup: "Punkte aufladen",
    nav_users: "Benutzerverwaltung",
    nav_livechat: "💬 Live-Chat",
    nav_logs: "📜 Protokoll",
    nav_roles: "⚙️ Rolleneinstellungen"
},

ru: {
    dash_aktif: "Активные опросы", dash_user: "Всего пользователей", dash_survey: "Всего опросов", dash_luncur: "Запущенные пользователи", dash_tukar: "Обменянные баллы", dash_keterangan: "🟢 Запущен = доступ к опросам активен · ⚪ Ожидание = ещё не запущен · 🧊 Замороженные не учитываются здесь.", dash_aktivitas: "Последние действия",
    halo: "Привет,", keluar: "Выйти",
    saldo_poin: "Баллы:", beruntun: "Серия:", tingkatan: "Уровень:",
    riwayat_judul: "История работы",
    riwayat_kosong: "Истории пока нет — начните опрос.",
    riwayat_misi: "Миссия завершена 🎉 ({a}/{b})",
    topup_ph: "Введите код пополнения (DT-XXXX-XXXX)", tukar_poin: "Обменять",
    pilih_tingkatan: "🏆 Выберите уровень участника",
    tier_sub: "Высокий уровень = больше заданий и сложнее, но больше бонус.",
    tier_warn: "⚠️ После начала миссии уровень заблокирован до её завершения.",
    bonus: "+{x}% баллов", penyelesaian: "заданий",
    hint: "Ваш опрос готов — готовы начать?",
    btn_survey: "Опрос", memproses: "Обработка...", pilih_dulu: "Сначала выберите уровень",
    msg_ok: "Отлично! Задание выполнено!", msg_no: "В этот раз не вышло. Попробуйте снова!",
    status_misi: " — Задание {a}/{b} • Бонус +{x}% баллов",
    selesai_judul: "🎉 Миссия завершена!",
    sum_tier: "Уровень участника", sum_jml: "Всего заданий", sum_ok: "Успешно выполнено",
    btn_baru: "🏆 Выбрать уровень снова",
    msg_saldo: "Недостаточно баллов — этому опросу нужно {x} баллов. Сначала используйте код пополнения!",
    msg_keuntungan: "Прибыль +{x} баллов (бонус {b}%)",
    otp_email: "📧 Email-OTP",
    otp_hp: "📱 OTP по телефону",
    nav_dashboard: "Панель",
    nav_images: "Управление опросами",
    nav_settings: "Настройки",
    nav_topup: "Пополнение баллов",
    nav_users: "Управление пользователями",
    nav_livechat: "💬 Живой чат",
    nav_logs: "📜 Журнал",
    nav_roles: "⚙️ Настройки ролей"
},

ar: {
    dash_aktif: "الاستبيانات النشطة", dash_user: "إجمالي المستخدمين", dash_survey: "إجمالي الاستبيانات", dash_luncur: "المستخدمون المطلقون", dash_tukar: "النقاط المستبدلة", dash_keterangan: "🟢 مطلق = وصول نشط للاستبيان · ⚪ انتظار = لم يُطلق بعد · 🧊 المجمّد لا يُحتسب هنا.", dash_aktivitas: "أحدث الأنشطة",
    halo: "مرحبًا،", keluar: "تسجيل الخروج",
    saldo_poin: "النقاط:", beruntun: "التتابع:", tingkatan: "المستوى:",
    riwayat_judul: "سجل الأعمال",
    riwayat_kosong: "لا يوجد سجل بعد — ابدأ استبيانًا.",
    riwayat_misi: "اكتملت المهمة 🎉 ({a}/{b})",
    topup_ph: "أدخل كود الشحن (DT-XXXX-XXXX)", tukar_poin: "استبدال",
    pilih_tingkatan: "🏆 اختر مستوى المشارك",
    tier_sub: "المستوى الأعلى = مهام أكثر وأصعب، لكن مكافأة نقاط أكبر.",
    tier_warn: "⚠️ بعد بدء المهمة، يبقى مستواك مقفلاً حتى انتهائها.",
    bonus: "+{x}% نقاط", penyelesaian: "مهام",
    hint: "استبيانك جاهز — هل أنت مستعد؟",
    btn_survey: "استبيان", memproses: "جارٍ المعالجة...", pilih_dulu: "اختر المستوى أولاً",
    msg_ok: "رائع! تمت المهمة!", msg_no: "لم تنجح هذه المرة. حاول مجددًا!",
    status_misi: " — مهمة {a}/{b} • مكافأة +{x}% نقاط",
    selesai_judul: "🎉 اكتملت المهمة!",
    sum_tier: "مستوى المشارك", sum_jml: "إجمالي المهام", sum_ok: "اكتمل بنجاح",
    btn_baru: "🏆 اختر المستوى مرة أخرى",
    msg_saldo: "النقاط غير كافية — يحتاج هذا الاستبيان إلى {x} نقطة. استبدل كود الشحن أولاً!",
    msg_keuntungan: "ربح +{x} نقطة (مكافأة {b}%)",
    otp_email: "📧 رمز البريد الإلكتروني",
    otp_hp: "📱 رمز الهاتف",
    nav_dashboard: "لوحة التحكم",
    nav_images: "إدارة الاستبيانات",
    nav_settings: "الإعدادات",
    nav_topup: "شحن النقاط",
    nav_users: "إدارة المستخدمين",
    nav_livechat: "💬 الدردشة المباشرة",
    nav_logs: "📜 السجل",
    nav_roles: "⚙️ إعدادات الأدوار"
}

};

// Daftar bahasa untuk pemilih (6 prioritas di atas)
var BAHASA_DAFTAR = [
    { kode: "id", nama: "🇮🇩 Indonesia" },
    { kode: "en", nama: "🇬🇧 English" },
    { kode: "zh", nama: "🇨🇳 中文" },
    { kode: "th", nama: "🇹🇭 ไทย" },
    { kode: "hi", nama: "🇮🇳 हिन्दी" },
    { kode: "ms", nama: "🇲🇾 Bahasa Melayu" },
    { kode: "ja", nama: "🇯🇵 日本語" },
    { kode: "ko", nama: "🇰🇷 한국어" },
    { kode: "vi", nama: "🇻🇳 Tiếng Việt" },
    { kode: "tl", nama: "🇵🇭 Filipino" },
    { kode: "es", nama: "🇪🇸 Español" },
    { kode: "pt", nama: "🇧🇷 Português" },
    { kode: "fr", nama: "🇫🇷 Français" },
    { kode: "de", nama: "🇩🇪 Deutsch" },
    { kode: "ru", nama: "🇷🇺 Русский" },
    { kode: "ar", nama: "🇸🇦 العربية" }
];

var DT_BAHASA_KEY = "dt_bahasa";

function dtBahasaAktif() {
    try { return localStorage.getItem(DT_BAHASA_KEY) || "id"; } catch (e) { return "id"; }
}

function dtT(kunci, cadangan) {
    var L = I18N[dtBahasaAktif()];
    return (L && L[kunci]) || cadangan;
}

function dtFmt(sablon, peta) {
    var hasil = sablon;
    for (var k in peta) hasil = hasil.split("{" + k + "}").join(peta[k]);
    return hasil;
}

function terapkanBahasa(kode) {
    try { localStorage.setItem(DT_BAHASA_KEY, kode); } catch (e) { /* abaikan */ }
    var L = I18N[kode] || I18N.id;

    // Arah baca: Arab kanan-ke-kiri
    try { document.documentElement.setAttribute("dir", kode === "ar" ? "rtl" : "ltr"); } catch (e) {}

    var els = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < els.length; i++) {
        var k = els[i].getAttribute("data-i18n");
        if (L[k]) els[i].textContent = L[k];
    }
    var phs = document.querySelectorAll("[data-i18n-ph]");
    for (var j = 0; j < phs.length; j++) {
        var k2 = phs[j].getAttribute("data-i18n-ph");
        if (L[k2]) phs[j].setAttribute("placeholder", L[k2]);
    }

    // Sinkronkan pemilih bahasa
    var sel = document.getElementById("pilih-bahasa");
    if (sel) sel.value = kode;

    // Beri tahu script.js untuk menyegarkan teks dinamis
    if (typeof window !== "undefined" && typeof window.__perbaruiTeksDinamis === "function") {
        try { window.__perbaruiTeksDinamis(); } catch (e) { /* abaikan */ }
    }
}

function buatPemilihBahasa() {
    var sel = document.getElementById("pilih-bahasa");
    if (!sel) return;
    if (!sel.options.length) {
        for (var i = 0; i < BAHASA_DAFTAR.length; i++) {
            var o = document.createElement("option");
            o.value = BAHASA_DAFTAR[i].kode;
            o.textContent = BAHASA_DAFTAR[i].nama;
            sel.appendChild(o);
        }
    }
    sel.value = dtBahasaAktif();
    sel.addEventListener("change", function() {
        terapkanBahasa(sel.value);
    });
}

// Jalankan saat skrip termuat (loader memanggil ini setelah DOM siap)
buatPemilihBahasa();
terapkanBahasa(dtBahasaAktif());
