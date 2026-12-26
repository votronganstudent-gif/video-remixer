# Phân tích bố trí phím và chuyển động theo ba video mẫu

## Phạm vi

Quan sát chuỗi hình 0,1 giây tại Sample1 4,6–6,1 s, Sample2 2,8–4,3 s, Sample3 5,1–6,6 s, và chuỗi 20 ms đã lưu trước đó. Video nguồn là 30 fps; nhãn hình là thời điểm seek, không chắc là timestamp chính xác của frame, và các ảnh có thể trùng frame. Đây là phân tích hình ảnh, chưa đo tọa độ vật thể qua camera, chưa bóc tách nốt giai điệu, chưa xác nhận vận tốc thực tế hay sai số từng va chạm.

## Bằng chứng

- **Sample1 4,6–5,0 s:** bóng đỏ đi qua vùng đường ray cong rồi rời vùng ray để tới thanh ở bên phải. Trong chuỗi 5,1–6,1 s bóng lần lượt ở gần các thanh trái/phải khác nhau; một số thanh đổi sáng quanh lúc bóng đến gần. Các vật thể hiện sẵn phía trước; bố cục không phải một dãy phím cùng khoảng cách trên một đường thẳng. Cần xét vận tốc rời ray và tiếp xúc bề mặt, không xem cả đoạn là rơi tự do không bị cản.
- **Sample2 2,8–4,3 s:** bóng đi qua thanh xanh/tím khoảng 2,9–3,0 s, vùng thanh vàng quanh 3,2–3,4 s, thanh xanh lá quanh 3,6–3,8 s và vùng thanh tím sau 4,0 s. Bóng, thanh và phần nền thay đổi vị trí trong khung; quan sát này phù hợp với camera theo bóng. Những khoảng cách nhìn thấy và các khoảng thời gian không đều; đây là dấu hiệu cho hướng bố trí linh hoạt, nhưng ước lượng từ góc nhìn 2D không phải đo chiều dài vật lý. Một số hình cho thấy bóng ở sát/bề mặt của phím chứ không chỉ ở giữa hai tường đứng.
- **Sample3 5,3–6,1 s:** bóng vào vùng ray đôi cong, di chuyển dọc ray từ trái sang phải ở các hình khoảng 5,4–5,9 s, sau đó rời vùng ray và đến gần một vật thể sáng khoảng 6,1–6,2 s. Hình tròn có họa tiết thay đổi hướng, nhưng chuỗi seek này không đủ để đo chính xác vận tốc góc hay kết luận không trượt. Đây là bằng chứng cho một pha di chuyển được dẫn hướng bên cạnh các pha bay/nảy.

Các ảnh minh họa: sequence1.png, sequence2.png, sequence3.png; fine1.png, fine2.png, fine3.png. Không thể suy ra tốc độ 3D bằng khoảng dịch chuyển của bóng trên màn hình nếu chưa bù camera và phối cảnh; sự gần/xa giữa vật thể trên màn hình cũng không trực tiếp là khoảng cách mét.

## Rule cập nhật theo yêu cầu

1. Dùng nốt giai điệu làm mốc mục tiêu. Không áp đặt khoảng cách cố định giữa các phím: chọn vị trí và góc phím dựa trên thời điểm nốt, quỹ đạo khả thi và bố cục giống mẫu.
2. Bóng phải có trạng thái liên tục gồm vị trí, vận tốc và quay. Vận tốc không bị gán lại để đuổi kịp từng phím. Chuyển động có thể thay đổi tự nhiên do trọng lực, mặt nghiêng, va chạm, lực cản và ma sát; “ổn định” là tránh tăng tốc vô hạn hoặc đổi tốc độ phi lý, không có nghĩa vận tốc luôn cố định trong pha rơi tự do.
3. Đặt các phím tĩnh sao cho quỹ đạo thực đi qua bề mặt tại mốc mục tiêu. Với vận tốc gần ổn định, quãng đường dọc đường đi xấp xỉ v × Δt; đây là xấp xỉ, không thay cho mô phỏng khi có gia tốc, nảy hay ray cong. Khoảng nốt ngắn thường đòi hỏi khoảng cách dọc đường đi ngắn hơn nếu vận tốc tương đương; không buộc như vậy trong mọi trường hợp.
4. Tại chạm, dùng hình học bóng và bề mặt, vận tốc tương đối, hướng pháp tuyến, đàn hồi và ma sát để tính vận tốc/độ quay sau chạm. Ray phải hỗ trợ bóng, phản lực và điều kiện rời ray; không trượt phải thỏa quan hệ giữa vận tốc tiếp tuyến và vận tốc góc. Nếu muốn giữ tốc độ dài hạn, cần xác định cơ chế năng lượng có thể giải thích được như ray, hình học, lực cản hoặc cơ cấu chủ động; không tự kẹp vận tốc hay reset động lượng.
5. Chỉ coi một nốt tương ứng một sự kiện chạm khi đã chỉ định ánh xạ giai điệu; nhạc đa âm có thể có nhiều âm cùng lúc. Âm và hiệu ứng gắn cùng event; các thành phần nhạc đệm không được tự động giả thành nốt bóng chạm.
6. Camera theo bóng mượt và cung cấp đủ vùng nhìn trước để phím hiện sẵn. Đánh giá vận tốc và khoảng cách trong hệ tọa độ thế giới; không dùng tốc độ di chuyển trên màn hình làm đại diện.
7. Bộ giải phải kiểm tra toàn bộ đường đi và mọi va chạm ngoài dự kiến, giới hạn tốc độ/độ quay dựa trên cơ chế đã mô tả, và báo rõ khi nhịp cùng các ràng buộc không khả thi. Cần đối chiếu thời điểm chạm và âm thanh trên file render, không chỉ so sánh lịch dự tính.

## Đối chiếu với prototype hiện tại

`scene-engine.js` đã đặt tọa độ ngang từng thanh dựa trên thời gian giữa các mốc, nên không phải tất cả phím có khoảng cách ngang cố định. Tuy nhiên, nó chỉ đảo vận tốc ngang tại các mặt đứng và giữ gia tốc rơi liên tục, nên vận tốc xuống tăng theo thời gian, không có lăn trên phím, không có ma sát/độ quay thực hay các đoạn ray theo mẫu. Điều này không đáp ứng mục tiêu vừa nêu. Chế độ xem chậm chỉ hỗ trợ kiểm tra và không sửa bản chất mô phỏng. Phải thay bộ quy hoạch/quỹ đạo và mô hình va chạm trước khi xem là video hoàn chỉnh.
