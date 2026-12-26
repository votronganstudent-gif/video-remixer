# Music Ball — dựng cảnh theo video tham chiếu

Ứng dụng dựng cảnh Music Ball theo nhạc và video tham chiếu. Mọi bước phân tích chạy cục bộ.

[TODO của dự án](TODO.md)

## Mở lại sau khi restart Windows

Nhấp đúp **Start-Music-Ball.cmd** tại thư mục dự án. Cửa sổ dòng lệnh giữ máy chủ chạy và mở trình duyệt tại http://127.0.0.1:3000/. Giữ cửa sổ mở khi đang dựng hoặc xuất. Dừng bằng Ctrl+C. Nếu máy chủ đang chạy, tệp chỉ mở lại trình duyệt. Nếu cổng 3000 thuộc ứng dụng khác, trình khởi động sẽ báo lỗi.

Có thể chạy thủ công trong PowerShell, không cần cài lại mỗi lần.

```powershell
Set-Location 'D:\VideoProjects\video-remixer'
npm.cmd start
```

Sau đó tự mở http://127.0.0.1:3000/. Không cần cấu hình khởi động cùng Windows.

## Cài đặt và chạy

Cần Node.js 18+ và Chrome hoặc Edge gần đây. Tại thư mục project:

```powershell
npm.cmd install
npm.cmd run build
node server.js
```

Mở http://127.0.0.1:3000. Các tệp nhạc và việc phân tích được xử lý cục bộ; mô hình Basic Pitch được phục vụ từ máy sau khi cài đặt, không gửi nhạc đến dịch vụ ngoài.

## Phối cảnh Concert trên máy

- Chọn một hoặc nhiều bài. Auto Generate local chọn chủ đề theo từ khóa, tên tệp và đặc trưng âm thanh. Chọn **Giáng sinh** để cố định chủ đề dù tên tệp thay đổi. Khi chọn nhiều bài, app xuất tuần tự và tạo liên kết tải riêng.
- Kéo JPG, PNG hoặc WebP vào từng ô tùy ý. Bóng, phím và ray nhận họa tiết trên bề mặt 3D. Nền dùng ảnh trực tiếp. Ảnh chủ đề cung cấp bảng màu. Các ô trống được tự phối. Nên dùng họa tiết liền mạch và ảnh nền dọc.
- Dựng cảnh để so sánh các biến thể. Khóa phần muốn giữ trước khi đổi seed. Lưu chủ đề vào thư viện của trình duyệt hoặc xuất JSON kèm tài nguyên để chuyển máy. Tệp JSON có thể chứa ảnh cá nhân.
- Lưới GLB/glTF tĩnh cho bóng và phím chỉ thay đổi hình hiển thị. Chọn hình gần với quả cầu và khối phím gốc để điểm chạm trông tự nhiên. App giữ nguyên hình va chạm.

Chế độ local phối tài nguyên đóng gói và họa tiết vẽ bằng mã. Từ khóa chọn phong cách có sẵn. App chưa sinh ảnh mới từ văn bản hoặc dựng lưới từ ảnh.

## Dựng tự động

Chọn MP3 ở trang chủ, để **Concert** và **Tự động · Auto Generate local**, chọn định dạng và bấm **Dựng và xuất từ MP3**. Nhấn liên kết tải khi hoàn tất. Không cần nhập video mẫu. Dùng Chrome có WebGL 2 và WebCodecs. MP4 cần H.264 và AAC, WebM cần VP8/VP9 và Opus. Chế độ Full HD chỉ áp dụng khi xuất Concert chính xác. Với nút tự động, nếu Basic Pitch quá 150 giây hoặc không dùng được, app sẽ thông báo và dùng bộ dò khởi âm. Nút hủy AI dừng toàn bộ lượt tự động.

Concert dùng Three.js để dựng phím có gá đỡ, ray đôi, bóng và camera phối cảnh. Quỹ đạo ban đầu được giải trong mặt phẳng. Bộ dựng sau đó chọn hướng theo chiều sâu trên từng cung bay, giữ độ lớn vận tốc ngang và thời điểm chạm. Bộ giải tính lại pháp tuyến và hệ số đàn hồi 3D theo xung lực. Bóng không đổi vận tốc khi vào và ra khỏi ray. Khi có xung đột, app giảm thay đổi độ sâu cục bộ rồi thử các biên độ nhỏ hơn, kể cả đường phẳng.

Mô hình dùng quét hình cầu với hộp định hướng cho phím và giá đỡ. Kiểm tra khoảng hở ray dùng dây cung và độ võng, dung sai tại mối nối là 1 mm. Phần ray mà bóng đang lăn trên đó được xử lý bằng ràng buộc tiếp xúc. Các trụ và góc bo được bao bằng hộp nên kiểm tra có thể loại một số phương án thực tế hợp lệ. Tọa độ vật lý dùng mét, trục Y dương hướng xuống. Trong JSON, dùng events[].spatial để đọc tọa độ, vận tốc và hệ số đàn hồi 3D, các trường ngoài spatial thuộc bài toán phẳng ban đầu.

Đèn định hướng tạo bóng đổ trên tường, tối đa ba nguồn sáng điểm theo các phím vừa chạm. Phần quầng sáng bổ sung vẫn dùng sprite. Neon chuyển vật liệu tại các mốc nhạc do khoảng nghỉ, bước nhảy cao độ và cường độ gợi ý. Việc chia đoạn là ước lượng. Xem changes trong báo cáo hình học để biết các mốc tính bằng giây kể từ khi bóng xuất hiện.

Xem [báo cáo kiểm tra Concert 3D](analysis/benchmark/RESULTS-3D.md) và [báo cáo ban đầu](analysis/benchmark/RESULTS.md). Mã nguồn Three.js ở scripts/concert-view.js. Sau khi chỉnh renderer hoặc worker, chạy npm.cmd run build rồi tải lại trang.

## Phân tích thủ công

Mở /reference.html và chọn tối đa ba video. Mẫu đầu tiên được chọn tự động. Trở về trang dựng để áp dụng hoặc chọn mẫu khác trước khi quay lại.

1. Chọn nhạc, bấm **Phân tích điểm khởi âm**. Có thể bấm thêm **Ước lượng giai điệu bằng AI**; tiến trình chạy trong worker và có thể hủy.
2. Mở **Kiểm tra và chỉnh nốt giai điệu** sau khi phân tích AI để sửa thời điểm, MIDI, thêm hoặc xóa nốt và bấm **Áp dụng chỉnh sửa**. Mốc đã sửa quyết định lúc chạm; MIDI dùng để nghe lại giai điệu tổng hợp, không thay đổi cao độ của nhạc gốc. Có thể sửa trực tiếp danh sách mốc hoặc chọn **Nghe và đánh dấu giai điệu**. Chế độ **Bay, trượt và lăn qua ray (thử nghiệm)** thử thêm ray giữa các cụm phím; có thể chọn chế độ khác, góc nhìn, màu bóng và màu phím.
3. Bấm **Tạo cảnh**, xem thử hoặc xuất WebM, MP4. Để xem kỹ đoạn nhanh, chọn khoảng thời gian theo nhạc gốc và tốc độ xem 0,5× hoặc 0,25×; video xuất giữ tốc độ gốc.

Tùy chọn **Vệt sáng theo bóng** vẽ các hạt theo những vị trí trước đó của quỹ đạo; đây là hiệu ứng hình ảnh và không tác động đến vật lý hay âm thanh.

Basic Pitch phát hiện nốt đa âm. Một bộ chọn heuristic theo dõi đường nốt liên tục, loại một số mốc phần đệm và dùng phổ để phục hồi nốt có thể bị bỏ sót hoặc sửa lỗi quãng tám; cả hai có thể nhầm nhạc đệm, thiếu nốt hoặc chọn sai giai điệu chính. Không coi kết quả là bản chép nhạc chính xác. Bản thu được phát liên tục và căn theo mốc chạm đầu tiên; nếu nhạc mở đầu dài, cảnh bắt đầu bằng nền trống để giữ toàn bộ đoạn đó. Bản thu đa âm không được tách giọng.

Phân tích AI có thể đánh dấu một nốt được chọn có vẻ kéo dài trong khi cao độ lân cận có biến đổi mạnh, và hiển thị các ứng viên MIDI trong bảng chỉnh nốt. Ứng dụng cũng thử đối chiếu câu nhạc sáu nốt lặp lại; khi có ít nhất ba tham chiếu phù hợp và bằng chứng phổ đạt ngưỡng, nó suy luận lại cao độ, giữ nguyên thời điểm và ghi `motif_inferred` cùng bằng chứng trong báo cáo. Các ứng viên có thể là họa âm quãng tám không được tự sửa. Đây là heuristic, không phải tách nguồn hoặc xác nhận giọng chính; kết quả vẫn cần được kiểm tra.

## Dựng 3D theo mẫu

Nếu chọn phân tích 8 giây đầu, ứng dụng dò tối đa 240 khung cách nhau 1/30 giây. Theo mặc định, với video dọc gần 9:16, ứng dụng lấy 30 khung để đo nền và ba chuỗi 32 khung bắt đầu ở 6%, 43% và 79% thời lượng. Bộ dò tìm đường tròn có độ tương phản cao ở vùng giữa khung. Hai trong ba tín hiệu gồm đổi hướng, vùng sáng gần bóng tăng và khởi âm gần đó tạo một ứng viên va chạm. JSON phân tích lưu các dấu hiệu tại từng mốc. Các khung có thể bị trùng khi seek. Hạt sáng, chuyển động camera và âm đệm có thể tạo kết quả sai.

Concert dùng chiều rộng phím và chuỗi đổi bên từ hồ sơ nếu có. Có thể chọn 3D tự do để áp dụng các quy tắc dưới đây. Hướng ban đầu, tỷ lệ chuyển động ngang và dọc, chuỗi đổi hướng, chiều dài vùng sáng và khoảng nghỉ gợi ý hướng nảy, kích thước phím và ngưỡng đặt ray. Kích thước bóng và độ lệch ngang điều khiển zoom và camera. Các tham số là ánh xạ có giới hạn từ hình chiếu. Thời điểm chạm luôn lấy từ nhạc mới.

3D tự do thử 16 phương án, thêm tối đa 16 nếu còn xung đột, ưu tiên ít xung đột, tốc độ thấp và có ray. Trọng lực 9,81 m/s². Phím tĩnh có hệ số đàn hồi 0,6 và ma sát 0,018. Ray ngang có ma sát 0,55 và va chạm theo pháp tuyến không đàn hồi. Khi tiếp xúc đủ ma sát để lăn ngay, bóng tiếp tục lăn đều đến mép. Nếu còn trượt hoặc quá chậm để rời mép thì bỏ ray ứng viên. Bộ quét kiểm tra cung bay và đoạn lăn với các hộp khác, đồng thời kiểm tra chồng lấn giữa vật thể. Mô hình chưa tái tạo ray cong 3D hoặc đo vật liệu từ video. Chế độ kết hợp cũ vẫn dùng được cho ray cong phẳng.

## Vật lý và giới hạn

Ở chế độ lăn, bóng được giả định lăn không trượt trên ray ngang, không có lực cản và phím có mặt bằng với ray. Ở chế độ nảy, bóng cầu lý tưởng lăn trên ray cong rồi rời ray với vị trí và vận tốc liên tục. Sau đó bóng chuyển động theo trọng lực hướng xuống và va chạm không ma sát với phím tĩnh. Phép giải dùng hệ số đàn hồi 0,6 giống nhau cho các phím; đây là giả định vật liệu, không phải thông số đo từ mẫu. Bộ kiểm tra quét bóng với tiết diện chữ nhật của phím, gồm mặt trước, mặt sau và hai cạnh, trong từng pha bay; các vật thể khác chưa có mô hình va chạm riêng. Những khoảng nghỉ dài có thể đòi hỏi tốc độ lớn.

Bộ tự bố trí thử thêm các góc phím hướng bóng chếch lên trước khoảng nghỉ dài, rồi chọn phương án ít xung đột và có vận tốc chạm cực đại thấp hơn trong nhóm đã thử. Vận tốc sau va chạm vẫn được tính từ pháp tuyến và hệ số đàn hồi; không có giới hạn vận tốc nhân tạo. Đây là tìm kiếm hữu hạn, không bảo đảm tìm bố cục tối ưu hoặc giữ vận tốc ổn định với mọi bài nhạc.

Cảnh thử riêng tại http://127.0.0.1:3000/rail-demo.html mô phỏng quả cầu lăn không trượt trên ray cong, kiểm tra phản lực và ma sát tĩnh, sau đó rời ray liên tục vào pha bay. Nó chưa được nối với bộ xếp phím hoặc video theo nhạc; chưa kiểm tra ray va vào những phím lân cận. Phép tích phân và kiểm tra tiếp xúc sử dụng bước thời gian hữu hạn, không phải chứng minh liên tục tuyệt đối.

Trong cảnh thử có thể chọn trạng thái vào ray đang trượt và quay ngược chiều. `sliding-rail.js` mô phỏng ma sát trượt làm thay đổi dần vận tốc và tốc độ quay, chuyển sang lăn khi đủ điều kiện ma sát tĩnh. Mô-đun này cũng được dùng trong chế độ bay, trượt và lăn thử nghiệm.

Chế độ **Bay, trượt và lăn qua ray** thử đặt ray sau những khoảng nghỉ dài và tính lại các phím phía sau. Không phải khoảng nghỉ nào cũng đặt được ray; trạng thái sau khi tạo cảnh cho biết số ray và số lần thử thất bại. Nếu phát hiện xung đột, ứng dụng từ chối tạo cảnh. Bóng bay được quét liên tục với các đoạn thẳng xấp xỉ ray; một số kiểm tra khác vẫn lấy mẫu hữu hạn, có thể bỏ sót; hình học 3D chưa được kiểm tra đầy đủ. Phần giai điệu vẫn cần kiểm tra vì AI có thể chọn nhầm.

Trong chế độ này, đường đi được đặt trên một mặt phẳng đứng nghiêng trong không gian 3D; bóng vì vậy có vận tốc theo chiều sâu trong hệ tọa độ thế giới, còn trọng lực vẫn hướng xuống. Ray được biểu diễn bằng hai thanh đối xứng qua mặt phẳng chuyển động. Bộ tính dùng bán kính tiếp xúc chiếu lên mặt phẳng, thay vì mặc định bằng bán kính quả cầu, để tính tốc độ quay và ma sát. Đây vẫn là mô hình lý tưởng hóa, với ray và phím cứng, vật liệu cố định và quỹ đạo bị giới hạn trong mặt phẳng đó.

Khi tạo cảnh có ray, ứng dụng đối chiếu phép quét thể tích lăng trụ bằng hai bộ giải: phép chiếu trong hệ tọa độ của mặt phẳng đường đi và phép quét hộp định hướng 3D trong hệ thế giới. Các va chạm phím còn được đối chiếu bằng xung lượng quả cầu 3D không ma sát; các pha bay kết thúc ở phím được tích phân độc lập trong hệ tọa độ thế giới 3D và so với vị trí, vận tốc tại điểm chạm. Bộ quét 3D có thể nhận vận tốc và trọng lực theo cả ba trục; mô-đun quả cầu 3D hỗ trợ đàn hồi, ma sát Coulomb và cập nhật hướng quay. Các điểm nối ray dự kiến trong khoảng dung sai 2 ms được loại khỏi cảnh báo. Bộ quy hoạch video hiện tại vẫn giữ tâm bóng trong một mặt phẳng; pha trên ray dùng cận bảo thủ và tính toán số.

`analysis/hybrid-probe.cjs` lưu phép thử dòng lệnh của bài nhạc đã cung cấp trong `analysis/hybrid-probe.json`. `hybrid-planner.js` được tạo từ cùng mã bằng `npm run build`; `output/music-ball-hybrid-ui.webm` là bản xuất thử từ chính giao diện.

Mô-đun `rail-clearance.js` có thể kiểm tra thận trọng vị trí bóng và đường ray ứng viên với tiết diện phím tĩnh trong mặt phẳng 2D. Nó trả các khoảng *có thể* tiếp xúc, gồm cả tiếp xúc dự kiến tại mối nối, và có thể báo dư; không xác định chính xác thời điểm va chạm, không kiểm tra toàn bộ hình học 3D và chưa nối với renderer. Một ray không trượt còn cần vận tốc quay ban đầu phù hợp với vận tốc tiếp tuyến; không được tự đổi tốc độ quay để ép bóng bám ray.

Chế độ kết hợp có thể đặt ray nối giữa một số cụm phím, nhưng chưa tái tạo chính xác camera và chuyển động của ba video mẫu. Kết quả WebGL là hình học 3D với đường bóng bị giới hạn trong một mặt phẳng, không phải mô phỏng 3D tổng quát. Các tham số vật lý chưa được đo chính xác từ video nguồn. Mô hình và đường nốt do AI đề xuất đều cần kiểm tra.

## Đối chiếu và kiểm tra

Chế độ xuất chính xác chia đều các khung giữa những thời điểm va chạm, với khoảng cách tối đa khoảng 1/60 giây và một khung bắt đầu tại mỗi mốc, bằng WebCodecs và Mediabunny; đây là video có tốc độ khung hình biến thiên. Cách chia này tránh tạo khung chạm cực ngắn khi mốc nằm sát một khung thông thường. Ứng dụng đọc lại timestamp video trong WebM sau khi mã hóa. CSV ghi khung đã mã hóa gần nhất, vận tốc trước/sau và pháp tuyến tại từng mốc dự kiến; vận tốc là giá trị mô phỏng, không được đo từ video mẫu. Chế độ thời gian thực chỉ ghi thời gian vẽ canvas và có thể rơi khung. Ứng dụng thử giải mã và so sánh một đoạn âm thanh của WebM với nguồn; phép đo một đoạn không xác nhận mọi nốt hoặc đồng bộ âm–hình của toàn video. Giới hạn nhạc 3 phút. Concert hỗ trợ tối đa 500 mốc, các chế độ còn lại tối đa 300 mốc. Với khoảng nghỉ từ 1,4 giây, Concert thử nối cung cong với ray thẳng để bóng tiếp tục lăn trước khi rời ray tới phím kế tiếp.

Báo cáo âm thanh theo mốc so sánh cửa sổ sóng âm 120 ms sau từng mốc trong phạm vi tìm kiếm ±20 ms. Những đoạn yên lặng, thiếu dữ liệu hoặc có nhiều độ lệch phù hợp được đánh dấu chưa xác định; phép so sánh này không nhận diện nốt giai điệu, không chứng minh lúc tai người nghe được âm và không bảo đảm phát hiện mọi độ lệch ngoài phạm vi tìm kiếm.

```powershell
npm test
```

Phân tích tham chiếu: [analysis/motion-layout-analysis.md](analysis/motion-layout-analysis.md) và [analysis/rules-draft.md](analysis/rules-draft.md). Phân tích nốt AI sử dụng [Spotify Basic Pitch](https://github.com/spotify/basic-pitch-ts), giấy phép Apache 2.0; thư viện và mô hình được cài trong `node_modules`.



Bộ chọn giai điệu AI theo dõi nốt liên tục, bỏ những khởi âm khác khi nốt được chọn vẫn ngân, và có thể phục hồi nốt lặp dựa trên bằng chứng phổ. Giới hạn mặc định là C4 để giảm bass; có thể hạ xuống G3 hoặc C3 trước khi phân tích nếu giai điệu trầm. Có thể nghe riêng nốt tổng hợp dự đoán. CSV nốt ghi `model` cho nốt từ mô hình và `spectral_recovery` cho mốc được ước lượng bổ sung, và `octave_correction` cho nốt được chỉnh quãng tám theo phổ; cột `strength` là độ mạnh ước lượng, không phải xác suất đúng. Việc này không chứng minh giọng được chọn là giai điệu chính trong mọi bản phối.

Trên 12 giây đầu của tệp người dùng, thứ tự 29 cao độ đầu ở cả hai lần xuất hiện đầu của kết quả thử khớp giai điệu ở tông Sol trưởng theo [bản nốt tham khảo](https://notenames.app/pieces/we-wish-you-a-merry-christmas-letter-notes). Đây là kiểm tra thứ tự cao độ của một đoạn và một bản nhạc; không xác nhận sai số thời gian hay phần còn lại của bài.



Kiểm thử xuất WebCodecs trong Chrome: chạy máy chủ rồi `node analysis/test-offline.cjs`. Công cụ mã hóa sử dụng [Mediabunny](https://mediabunny.dev/) theo giấy phép MPL-2.0.

Khung tại thời điểm chạm không bảo đảm mọi trình phát hoặc màn hình đều hiển thị khung đó: một số trình phát có thể bỏ khung khi hiển thị. Timestamp khớp cũng không chứng minh AI đã chọn đúng giai điệu hoặc hình ảnh trùng mẫu.

