# Giới hạn phân biệt các mốc còn mơ hồ

Phần dưới đây kiểm tra những gì có thể suy ra từ tệp MP3 đa âm hiện có; không coi các phép đo là bản chép giai điệu chuẩn.

Tại 32,264 giây, A4 được bộ chọn giữ nhưng hệ số phức quanh A4 thay đổi ít; G4 và B4 có biến đổi lớn hơn. Tuy nhiên G4 (MIDI 67, khoảng 392 Hz) đúng bằng bốn lần G2 (MIDI 43, khoảng 98 Hz), trong khi B4 (khoảng 493,9 Hz) cách họa âm bậc năm của G2 khoảng 3,9 Hz. Cửa sổ 80 ms có thang phân giải tần số khoảng 12,5 Hz. Do đó năng lượng tại những tần số này có thể chứa họa âm, phần đệm hoặc nốt giai điệu chồng lên nhau. Độ giống giữa bốn thành phần phổ G ở 32,264 và 0,731 giây là bằng chứng lặp lại hỗn hợp, không tách được nhạc cụ.

Tại 48,681 giây, C5 đúng gấp đôi tần số C4. Hai thành phần cùng tăng mạnh, nhưng từ một bản phối đơn lẻ không thể kết luận riêng thành phần C5 là nốt được chơi độc lập hay chỉ là họa âm của C4. Một bản chép nhạc phổ biến có thể làm tham chiếu cho trật tự giai điệu, song không chứng minh bản phối cụ thể không có biến thể hoặc nốt trang trí.

Thời điểm chạm được giữ nguyên. Sau đối chiếu câu lặp, hai cao độ 31,823 và 32,264 giây được suy luận lại trong `music-ball-melody-inferred.csv` và đánh dấu `motif_inferred`; C5 tại 48,681 giây vẫn chỉ là ứng viên có thể là họa âm. Tệp `melody-phase-evidence.json`, `melody-alternatives.json` và `melody-timbre-comparison.json` chứa số liệu có thể tái tạo. `final-melody-evidence.json` ghi 12 mốc còn có biên độ khởi âm yếu; cả 12 có ngữ cảnh lặp trong bản thu, nhưng một số sự khớp phụ thuộc hai cao độ đã suy luận và âm đệm cũng có thể lặp. Xác nhận độc lập giọng chính cần một nguồn tham chiếu phù hợp với đúng bản phối, chẳng hạn giai điệu tách riêng hoặc MIDI/bản chép nhạc được căn với bản thu.
