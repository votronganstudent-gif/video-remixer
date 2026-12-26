# Điểm cần kiểm tra thêm trong giai điệu

Trong bài “We Wish You A Merry Christmas”, mốc 48,681 giây hiện được chọn là MIDI 60 (C4); các mốc ngay trước và sau được chọn là MIDI 71. Basic Pitch có một nốt C4 bắt đầu khoảng 48,677 giây, nhưng không cho thấy nốt C5 riêng trong khoảng đó.

Với cửa sổ Hann 80 ms trên tín hiệu đơn kênh 22.050 Hz, biên độ ước tính ở C4 tăng từ khoảng 0,0032 (cửa sổ bắt đầu 48,581 giây) lên 0,0808 (48,696 giây); ở C5 tăng từ 0,0014 lên 0,0754. C5 có thể là họa âm bậc hai của C4 hoặc một nốt riêng, nên phép đo này không xác định được nhạc cụ hay chứng minh C4 là giai điệu chính. Mốc được giữ nguyên và đánh dấu chưa xác minh; không tự xóa hay đổi quãng tám chỉ dựa vào việc giống một câu nhạc khác.

Hai câu được đối chiếu với bản nhạc tham khảo trước đó chỉ xác nhận thứ tự cao độ của 29 nốt ở mỗi câu, không xác nhận toàn bộ bài hoặc thời điểm khởi âm của từng nốt. Xem `evaluate-two-phrases.cjs`.

Một điểm khác cần kiểm tra là 31,823 giây: AI chọn C4, trong khi tại cửa sổ phân tích sau điểm đó tín hiệu ở cả C4 và D4 đều mạnh (xấp xỉ 0,085 và 0,076 theo phép đo Goertzel 120 ms). Hai câu trước có D4 ở vị trí nhạc tương tự, nhưng sự hiện diện đồng thời của nhiều nốt không chứng minh nhạc cụ nào là giai điệu chính hoặc rằng các câu phải giống hệt nhau. Cao độ này chưa được đổi tự động; thời điểm va chạm cũng chưa được xác nhận bằng phép đo cao độ.

Tại 32,264 giây, thành phần A4 được chọn có biến đổi phức trước/sau tương đối nhỏ (khoảng 0,068), còn G4 có biến đổi lớn hơn (khoảng 0,952) và được xếp là ứng viên thay thế trong `melody-alternatives.json`. Tuy nhiên cùng lúc còn có G ở các quãng thấp hơn và một số nốt khác, nên G4 có thể gồm họa âm hoặc phần đệm. Đây là bằng chứng cần xem xét, không đủ để xác định chắc chắn giọng chính hay tự thay mốc chạm.

So sánh thêm bốn biên độ theo các quãng G2–G5 cho thấy mẫu tại 32,264 giây có cosine khoảng 0,9997 với mẫu tại 0,731 giây; bốn biên độ D tại 31,823 giây có cosine khoảng 0,983 với mẫu tại 0,279 giây. Với mốc 48,681 giây, các cosine với ba mốc C5 tham chiếu chỉ khoảng 0,72–0,74. Dữ liệu tại `melody-timbre-comparison.json`. Đây chỉ là so sánh bốn thành phần phổ: hợp âm, bass và họa âm trùng nhau vẫn có thể cho kết quả giống nhau; không phải phép tách nhạc cụ hay xác nhận giai điệu.
