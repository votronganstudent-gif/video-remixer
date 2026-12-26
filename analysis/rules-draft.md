# Phân tích ban đầu ba video mẫu và rule đề xuất

## Phạm vi và độ tin cậy

Đầu vào: Sample1.mp4, Sample2.mp4, Sample3.mp4 do người dùng cung cấp. Cả ba đều có khung hình 576 × 1024 (9:16); thời lượng lần lượt khoảng 60,73 s, 7,91 s và 52,10 s. Đã trích 16 khung phân bố trong mỗi video, cùng các chuỗi 16 khung cách 0,1 s ở Sample1 4,0–5,5 s, Sample2 2,0–3,5 s và Sample3 4,0–5,5 s. Thời điểm dưới đây là xấp xỉ, phụ thuộc bước lấy mẫu. Sau bước đầu, đã giải mã âm thanh cả ba mẫu và kiểm tra ba đoạn ngắn với bước lấy mẫu hình 20 ms; chưa kiểm tra mọi frame hoặc nhận diện nốt, chưa đủ chứng cứ xác định sai số va chạm–nốt hay khẳng định vật lý chính xác. Bộ rule là bản dự thảo cần kiểm chứng thêm trước khi coi là chuẩn.

## Mục tiêu quan sát được

Một quả bóng làm nhân vật chính di chuyển qua chuỗi vật thể có thể phát sáng trong không gian 3D giả lập. Camera theo hành trình, tạo cảm giác bóng đang chơi một chuỗi âm nhạc qua tương tác với các vật thể. Sample3 có chữ “Guess The Song” ở đầu: ít nhất một biến thể mang mục tiêu trò chơi đoán bài hát. Không kết luận cả ba video có cùng nhạc, cùng cơ chế âm thanh hoặc cùng luật thiết kế từng vật thể.

## Bằng chứng theo mẫu

- Sample1: bóng đỏ trên nền xám/nâu, mở đầu trên đường ray; các khung 4,0–5,5 s cho thấy bóng đi qua các bậc phát sáng và một đoạn ray cong, phía dưới có thêm chuỗi vật thể tối. Các đoạn về sau xuất hiện vật thể dạng ống sáng và hiệu ứng hạt. Mẫu có nhiều loại cấu phần; không thể rút ra quy tắc tất cả điểm chạm đều là cùng một kiểu bậc.
- Sample2: bóng nhiều màu, nền rất tối; từ khoảng 2,0–3,5 s bóng đi dọc một chuỗi thanh chữ nhật, các thanh gần đường đi chuyển sang những màu sáng trong khi các thanh phía trước tối. Cuối video thấy lại bóng trên ray. Chuỗi khung cho thấy trạng thái sáng gắn gần hành trình bóng, nhưng chưa xác định chính xác frame chạm hay chứng minh thanh luôn chỉ sáng đúng một lần.
- Sample3: bóng vàng, vệt hạt sáng kéo dài; phía trước có các thanh tối, phía sau xuất hiện thanh sáng và các đường cong kiểu ray. Nền thay đổi giữa tông nâu và xanh; 4,0–5,5 s bóng đổi hướng qua chuỗi vật thể rồi đến vùng ray cong. Chữ “Guess The Song” có ở đầu, không thấy trong các khung đại diện về sau.

## Rule đề xuất cho bản dựng mới

1. **Mục tiêu:** hình ảnh thể hiện một hành trình liên tục của bóng, trong đó các tương tác có thể nghe và nhìn thấy đóng góp vào giai điệu. Phải cho phép thay bóng, bề mặt, vật thể, màu, vật liệu, nhạc và hiệu ứng mà vẫn giữ cấu trúc hành trình. Các mẫu không chứng minh mọi beat, mọi nốt hoặc mọi tiếp xúc vật lý đều nhất thiết phải phát một nốt.
2. **Phân tích nhạc:** xác định timestamp nốt/onset mục tiêu, cao độ nếu xác định được, thời lượng và độ tin cậy. Beat chỉ là một lớp thông tin, không thay thế danh sách nốt. Với bản phối đa âm hoặc nhạc nén, tách nguồn và nhận diện nốt có thể sai; cho phép chỉnh thủ công. Không giả định một lần chạm có thể tái tạo chính xác toàn bộ bản phối đa âm.
3. **Một nguồn sự kiện chung:** lưu event va chạm với `time`, vật thể, điểm tiếp xúc, vận tốc tương đối và note/âm thanh được gán. Renderer và audio scheduler cùng đọc timestamp đó: âm thanh được kích hoạt từ sự kiện chạm; trạng thái sáng, hạt hoặc phản ứng của vật thể cũng dùng cùng event khi được cấu hình. Cần bù độ trễ âm và giới hạn khung hình khi xuất. Một audio track phối sẵn không chứng minh âm được sinh bởi va chạm; nếu dùng track này phải kiểm định độ lệch và không khẳng định nhân quả.
4. **Vật lý bay/nảy:** mô phỏng vận tốc, gia tốc trọng lực, điểm chạm theo hình dạng thật của bóng và vật thể. Vận tốc pháp tuyến sau va chạm được tính từ vận tốc trước va chạm và hệ số đàn hồi, có tính đến vận tốc bề mặt; tiếp tuyến chịu ma sát và quay nếu mô hình yêu cầu. Không tự đổi hướng/vận tốc vô cớ giữa hai va chạm để ép khớp nốt. Tính va chạm liên tục hoặc nội suy thời điểm tiếp xúc để giảm xuyên vật thể và sai số frame.
5. **Lăn/trượt/đường ray:** phân biệt tiếp xúc duy trì, lăn không trượt, trượt và bay; cho phép ma sát, mômen quán tính và chuyển động quay phù hợp. Tại mép ray, vận tốc rời ray phải liên tục theo trạng thái tức thời; không tự áp đặt mọi quãng nghỉ đều có ray. Kiểm tra quả bóng được đỡ đúng bởi hình học ray, không treo lơ lửng.
6. **Quy hoạch theo nhạc:** chọn vị trí/góc/hình dạng và thứ tự vật thể để cho phép bóng tới vùng tiếp xúc ở các timestamp mục tiêu với trạng thái động học hợp lệ. Giải theo chuỗi liên tục chứ không giải mỗi cung độc lập. Nếu bất khả thi, báo rõ nốt, sai số và ràng buộc mâu thuẫn; cho phép đổi bố cục, chọn nốt, thời điểm bắt đầu, vật liệu hoặc thêm cơ cấu tác động có chủ đích. Không hứa mọi bản nhạc đều đạt trong cùng bố cục và vật lý thụ động.
7. **Thị giác:** video dọc 9:16 là đặc điểm chung của ba mẫu; bóng dễ theo dõi, tiền cảnh là vùng tương tác, vật thể phía trước còn tối và vật thể đã tương tác có thể sáng. Camera theo chuyển động một cách liên tục; tham số góc, ánh sáng, màu, vệt hạt, nền, text và vật liệu cần cấu hình. Không cố định góc 20°, màu, khoảng cách hay quy tắc ray từ wiki cũ.
8. **Kiểm thử:** xuất bảng sự kiện có thời gian nốt mục tiêu, thời gian va chạm mô phỏng và lệch ms; kiểm tra frame trước/chạm/sau, overlap, vận tốc và tính liên tục, tiếp xúc ray, tiếng được kích hoạt từ event, và audio/video sau render. Lấy mẫu các đoạn đầu, giữa, cuối và đoạn nốt nhanh, khoảng nghỉ. Kiểm thử cả video ngắn trước khi render dài.

## Giới hạn cần giải quyết trước khi chốt rule

- Cần phân tích nốt và đối chiếu chính xác từng frame để đo sync cho các mẫu; không thể kết luận chúng đạt sai số bao nhiêu từ các ảnh lấy mẫu thưa.
- Camera chuyển động và hình chiếu 2D che khuất chiều sâu: không thể suy ra chính xác trọng lực, kích thước thật, ma sát hoặc hệ số đàn hồi chỉ từ vài khung hình; cần ước lượng và gắn độ tin cậy, không tuyên bố khôi phục vật lý thật của video.
- Chưa thể kết luận từng cú chạm tạo ra nốt nào, có bao nhiêu lớp nhạc độc lập, hay vật thể tự có cơ chế truyền lực; các chi tiết này cần xem/đo bổ sung.


## Đối chiếu hình và âm thanh bổ sung

Các track video đều có 30 fps cố định (mỗi frame khoảng 33,33 ms) theo bảng thời gian MP4. Âm thanh được giải mã ở 48 kHz, 2 kênh; đây là tốc độ giải mã của AudioContext, không khẳng định tốc độ gốc của track. Để tìm dấu hiệu âm thanh, lấy RMS mỗi cửa sổ 5 ms và so sánh với trung bình 50 ms trước đó. Đây là đợt tăng năng lượng, **không phải** máy nhận dạng nốt hay thời điểm khởi âm chính xác. Bảng hình được lấy bằng cách seek HTML video mỗi 20 ms; do video là 30 fps một số ảnh trùng frame, nhãn thời gian là thời điểm seek, không phải xác nhận timestamp chính xác của frame. Việc so sánh này chỉ là kiểm tra sơ bộ theo timeline trình duyệt.

| Mẫu và vùng | Bằng chứng hình (thời điểm seek) | Âm thanh gần đó | Nhận định |
|---|---|---|---|
| 1, 4,10–4,40 s | Bóng tiến đến thanh; thanh tối ở 4,26 s và sáng ở ảnh 4,28 s | Đợt tăng năng lượng tại 4,205 s | Có sự kiện gần nhau nhưng lệch biểu kiến khoảng 75 ms; chưa thể gán âm đó cho thanh, xác nhận thời điểm chạm hay kết luận video lỗi sync. |
| 2, 2,20–2,50 s | Bóng ở sát thanh, thanh phía dưới tối ở 2,36 s và sáng ở 2,38 s | Đợt tăng năng lượng tại 2,365 s | Có tương quan thời gian khoảng 15 ms theo nhãn seek, nhưng sai số frame và sai số phát hiện onset lớn hơn giá trị này; không diễn giải là độ lệch thực. |
| 3, 4,30–4,60 s | Thanh bên phải tối ở 4,36 s và sáng ở 4,38 s; thanh bên trái tối ở 4,48 s và sáng ở 4,50 s | Đợt tăng năng lượng tại 4,355 s và 4,500 s | Hai lần đổi sáng gần các đợt tăng năng lượng; vẫn chưa chứng minh âm do va chạm sinh ra hoặc đo chính xác sai số chạm–âm. |

Ảnh kiểm chứng: `fine1.png`, `fine2.png`, `fine3.png`; dữ liệu thô `audio-events.json`. Nhiều đỉnh phụ trong audio là dao động của một âm kéo dài; không coi mỗi đỉnh là một nốt. Track có thể có phần đệm hoặc nhiều nguồn âm đồng thời. Dữ liệu chưa đủ để suy ra rule mọi tiếp xúc đều tạo âm hay mọi âm đều là va chạm; đó là quyết định thiết kế cho hệ thống mới, cần dựa trên yêu cầu cụ thể.

## Tiêu chí kỹ thuật cho renderer mới

- Va chạm âm nhạc là event rời rạc; tiếp xúc kéo dài hoặc lăn trên ray không liên tục phát lại cùng note. Cho phép chỉ định đối tượng/nốt và chống kích hoạt lặp tới khi bóng đã tách khỏi bề mặt.
- Timestamp event tính trong mô phỏng bằng giây, âm thanh dựng offline theo cùng timeline, frame video lấy mẫu tại t = frame / fps. Kiểm tra thời điểm xuất âm theo mẫu âm và thời điểm hình chạm nằm giữa hai frame liên tiếp; không tuyên bố đồng bộ hình chính xác đến ms từ video 30 fps.
- Kiểm tra tương tác hình cầu với mặt 3D và vận tốc pháp tuyến tương đối; không coi một phép giải quỹ đạo riêng lẻ là bằng chứng rằng va chạm liên tiếp hợp lệ. Mọi lực đẩy chủ động phải có cơ chế và được ghi rõ.
- Với nhạc có nhiều nốt trùng lúc, một bóng và một điểm chạm đơn lẻ không mặc nhiên biểu đạt được tất cả các giọng; cần quy định giọng chính, phần đệm, hoặc cơ chế nhiều âm/multiple balls.
- Trước khi nhân rộng, lập một cảnh kiểm thử gồm bóng, hai vật thể và ray, cho phép xem camera, vật lý, bảng sự kiện và video render; chỉ kiểm nhận khi kiểm tra được âm, frame, xuyên vật thể và liên tục động học.

## Cảnh thử kèm theo

Chạy `node server.js` và mở `http://127.0.0.1:3000/demo.html`. Cảnh dùng bóng điểm có bán kính hiển thị, hai phía là thanh đứng, trọng lực 9,81 m/s² và va chạm đàn hồi tuyệt đối theo phương ngang. Các vị trí thanh được bố trí theo quỹ đạo đã tính; mỗi sự kiện va chạm được ánh xạ sang một nốt tổng hợp và trạng thái sáng. Ở đây thời gian nốt đã được mô phỏng tính sẵn rồi lập lịch trước để giảm độ trễ trình duyệt, không phải nhạc được nhập. Cảnh thử không có ray, không mô phỏng quay/ma sát, không render video và chưa phải bản tái tạo mẫu. Đó là những phần còn cần phát triển và kiểm thử.
