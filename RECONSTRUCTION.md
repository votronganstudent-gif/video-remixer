# Định hướng dựng lại từ video tham chiếu

Bản hiện tại trong giao diện là nguyên mẫu thay đổi tốc độ video, **không đáp ứng** bài toán dựng lại và thay thế đối tượng. Không dùng kết quả đó làm video cuối cùng.

## Quy trình cần thực hiện khi có video mẫu

1. Trích thông số, chia cảnh và quan sát từng đoạn; lập bảng mốc thời gian cho bố cục, nền, máy quay, đối tượng, quỹ đạo bóng, lần tiếp xúc, phản ứng phím, nhịp và hiệu ứng. Ghi lại bằng chứng, độ tin cậy và các điểm chưa xác định; không suy diễn quy tắc bắt buộc chỉ từ một khung hình.
2. Thống nhất danh sách quy tắc giữ nguyên và thành phần có thể thay: hình bóng, chất liệu, phím, nền, âm thanh, bố cục và hành vi. Có thể tách tham số theo từng cảnh.
3. Dựng lại các lớp nền, phím, bóng và hiệu ứng trong renderer, dùng quỹ đạo và sự kiện tiếp xúc từ mô hình cảnh thay vì lấy khung hình từ video mẫu.
4. Phân tích nhạc mới và xác định onset/nhịp, cho phép điều chỉnh các điểm mục tiêu. Giải quỹ đạo và kiểm tra va chạm trước khi kết xuất; nếu không khả thi, báo rõ xung đột và điều chỉnh vị trí phím, lựa chọn nhịp, thời điểm bắt đầu hoặc quy tắc theo lựa chọn của người dùng.
5. Render video kèm nhạc, kiểm tra hình ảnh, sai lệch thời điểm tiếp xúc và tính nhất quán vật lý; so sánh với quy tắc đã duyệt.

## Mô hình vật lý bước đầu

`physics.js` kiểm tra một trường hợp lý tưởng: bóng bay trong trường trọng lực đều, không có lực cản, chạm mặt phẳng ngang đứng yên; va chạm dùng hệ số đàn hồi cố định. Tọa độ theo mét, thời gian theo giây và chiều cao hướng lên. Cần chọn tỉ lệ pixel/mét hoặc một giả định tỉ lệ, vì video 2D không tự cung cấp kích thước thực. Quỹ đạo giữa hai lần chạm được giải từ vị trí và thời gian; vận tốc sau va chạm phải phù hợp hệ số đàn hồi. Không thể bảo đảm khớp tùy ý tất cả các nhịp với bố cục và vật lý cố định cùng lúc. Phím chuyển động, ma sát, góc va chạm, bóng quay và góc nhìn cần mô hình riêng khi video mẫu cho thấy chúng cần thiết.

Nguồn tham khảo: [Free fall](https://en.wikipedia.org/wiki/Free_fall), [Coefficient of restitution](https://en.wikipedia.org/wiki/Coefficient_of_restitution). Đây là mô hình gần đúng, không phải chứng nhận hành vi thực tế.

## Dữ liệu còn thiếu

Video mẫu, nhạc mới và yêu cầu thay đổi cụ thể. Chưa thể xác định quy tắc bắt buộc, kiểu cảnh hoặc mức độ tự động phân tích phù hợp khi chưa xem video.

