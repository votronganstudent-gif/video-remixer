# TODO

## AI Creative Director — phiên triển khai sau

- [ ] Kiểm tra GPU, VRAM, RAM và dung lượng trước khi chọn model. Giữ chế độ phối theo quy tắc hiện tại khi không có dịch vụ AI.
- [ ] Ollama đọc mô tả tiếng Việt hoặc tiếng Anh và trả JSON cho nền, bóng, phím, ray, ánh sáng, bảng màu và seed. Kiểm tra cấu trúc trước khi áp dụng, ưu tiên ảnh đã tải lên và đối tượng khóa.
- [ ] ComfyUI sinh nền dọc và texture liền mạch từng vật thể từ kế hoạch. Cho xem trước, tạo lại từng phần, hủy tác vụ và lưu kết quả cục bộ theo seed, model và workflow.
- [ ] Three.js dùng các tài nguyên này trong creative/studio.mjs và scripts/concert-view.js. Dùng chung cấu hình khi xem trước và xuất. Giữ hình va chạm và mốc nhạc độc lập với phần mỹ thuật.
- [ ] Kiểm thử với Baby Room và một chủ đề chưa có preset. Thử khi từng dịch vụ offline, lưu và mở lại chủ đề, kiểm tra không gửi dữ liệu ra ngoài máy.

Hiện tại creative/brief.mjs phân tích bằng quy tắc. Chưa có kết nối Ollama hoặc ComfyUI.
