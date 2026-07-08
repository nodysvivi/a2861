import re

with open('src/App.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

replacements = [
    (r"Linh Hồi Ký rút gọn để tránh QuotaExceeded", "Lịch sử rút gọn để tránh quá tải"),
    (r"LinhChau_HoiUc", "ChatHistory"),
    (r"Tu Tiên dịu dàng của trợ lý", "chuyên nghiệp, thân thiện của trợ lý"),
    (r"Trận pháp thông suốt! Khí huyết dồi dào, sẵn sàng độ kiếp", "Hệ thống kết nối thành công! Đã sẵn sàng hoạt động"),
    (r"Linh căn dị dạng", "Định dạng model không đúng"),
    (r"Hãy 'Tẩy Linh'", "Hãy 'Xóa Chat'"),
    (r"Trận pháp chạm giới hạn Thiên Đạo", "Đạt giới hạn máy chủ"),
    (r"Thiên Đạo vô thường không phản hồi", "Máy chủ không phản hồi"),
    (r"Linh Căn", "Model ID"),
    (r"Linh căn", "Model ID"),
    (r"Linh ảnh tích tụ", "Hình ảnh đính kèm"),
    (r"Ban hành Linh Lệnh/Chiếu Chỉ \(Mệnh lệnh tối cao\)", "Gửi tin nhắn (Ưu tiên)"),
    (r"Bí Pháp bọc thoại", "Cấu hình bọc thoại"),
    (r"Vũ Đài Thử Nghiệm", "Khu vực Thử Nghiệm"),
    (r"Linh lực:", "Tên Server:"),
    (r"\[LINH LỆNH/CHIẾU CHỈ\]", "[LỆNH TỐI CAO]"),
    (r"LINH LỆNH", "GỬI LỆNH"),
    (r"LINH LINH ĐÀM ĐẠO", "MÀN HÌNH CHAT"),
    (r"HỒI KÝ ĐÀM ĐẠO", "LỊCH SỬ CHAT"),
    (r"HUYNH ĐANG ĐÀM ĐẠO TRONG KIẾT GIỚI IFRAME BỊ GIỚI HẠN!", "ỨNG DỤNG ĐANG CHẠY TRONG IFRAME BỊ GIỚI HẠN!"),
    (r"BỨT PHÁ KIẾT GIỚI \(LAUNCH APP\)", "MỞ TRÊN TAB MỚI (LAUNCH APP)"),
    (r"Kết giới:", "Môi trường:"),
    (r"KIẾT GIỚI", "IFRAME"),
    (r"trợ lý đang đợi lời dặn dò từ bạn\.\.\. \([^\)]+\)", "Nhập mô tả của bạn để bắt đầu..."),
    (r"BỊ PHONG ẤN", "MẤT KẾT NỐI"),
    (r"PHONG ẤN", "NGẮT KẾT NỐI"),
    (r"\(✿˵◡‿◡˵\)", ""),
    (r"\(\* ˘ ⌣ ˘ \*\)", ""),
]

for old, new in replacements:
    content = re.sub(old, new, content)

with open('src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done replacing.")
