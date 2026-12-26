// One-time updates to the Vietnamese UI wording and default motion.
const fs=require('node:fs');
const file='scene.html';let html=fs.readFileSync(file,'utf8');
function replace(oldText,newText){if(!html.includes(oldText))throw Error('Missing UI text: '+oldText);html=html.replace(oldText,newText);}
replace('<option value="bouncing">','<option value="bouncing" selected>');
replace('Các đoạn nhạc trước mốc đầu tiên không được đưa vào cảnh.','Phần nhạc trước mốc đầu được giữ khi vừa với đoạn mở đầu; nếu quá dài, ứng dụng sẽ báo phần bị cắt.');
replace('Âm thanh gốc được chia tại các mốc rồi lập lịch từ các sự kiện chạm. Phần âm thanh trước mốc đầu bị cắt.','Âm thanh gốc phát liên tục và được căn theo điểm chạm đầu tiên; danh sách mốc quyết định thời điểm bóng chạm.');
replace('phân tích nhạc và đặt các phím theo thời điểm bóng lăn tới.','phân tích nhạc và đặt các phím theo thời điểm bóng chạm.');
fs.writeFileSync(file,html);
