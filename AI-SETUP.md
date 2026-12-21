# Voice Studio – Windows 10, iPhone và AI MP3

## Mở và cài ứng dụng trên laptop Windows 10

1. Mở **Microsoft Edge** (khuyến nghị) và vào https://tungag2001-png.github.io/voice-studio-free/.
2. Nếu thấy nút **Cài ứng dụng lên máy**, nhấn nút và xác nhận Install.
3. Nếu không thấy nút, mở menu Edge **… → Apps → Install this site as an app**.
4. Ứng dụng sẽ có cửa sổ riêng trong Start Menu. Có thể ghim vào Taskbar.

Ứng dụng dùng Web Speech API. Trên Microsoft Edge, ưu tiên giọng Việt tự nhiên **Microsoft NamMinh Online (Natural)** nếu trình duyệt trả về giọng này; **HoaiMy Online (Natural)** là lựa chọn nữ. Edge có thể cung cấp các giọng online này khi có Internet. Chrome/Firefox có thể không liệt kê các giọng Edge Natural.

### Nếu Edge chưa có giọng tiếng Việt

- Vào **Start → Settings → Time & Language → Language → Add a preferred language → Vietnamese**.
- Chọn **Options** và cài thành phần Speech/giọng nói nếu Windows hiển thị.
- Có thể cài giọng hệ thống **An** qua Narrator Settings: **Windows + Ctrl + N → Add legacy voices → Manage voices → Add voices → Vietnamese**.
- Đóng hẳn trình duyệt, mở lại trang và nhấn **Tải lại danh sách giọng**.

Tham khảo Microsoft: https://support.microsoft.com/vi-vn/accessibility/windows/narrator/appendix-a-supported-languages-and-voices

## Các chức năng miễn phí trên máy

- Đọc văn bản với giọng tiếng Việt đã cài/được Edge cung cấp.
- Tạm dừng, tiếp tục, dừng; chỉnh tốc độ, cao độ, âm lượng.
- Mở tệp TXT/MD và lưu văn bản ra TXT.
- Đọc miễn phí bằng Speech Synthesis không gửi văn bản lên máy chủ. Chức năng đọc tại máy không xuất MP3; MP3 nằm trong chế độ AI.

## Chế độ AI tạo MP3

Website dùng Cloudflare Worker làm cổng bảo vệ API key. Thêm 2 Secret trong Worker Settings → Variables and Secrets:

- **ELEVENLABS_API_KEY**: API key riêng của tài khoản ElevenLabs.
- **VOICE_STUDIO_ACCESS_TOKEN**: tự tạo chuỗi ngẫu nhiên tối thiểu 32 ký tự.

Không đưa các khóa này vào GitHub, HTML hoặc cuộc trò chuyện. Sau khi thêm Secret, Deploy lại Worker.

Mở Voice Studio, nhập Access Token vào ô mã truy cập và nhấn **Kiểm tra máy chủ**. Khi cả hai Secret hiện diện, nhấn **Nghe thử giọng** trước; sau đó tạo MP3 dài.

Giọng mặc định là **Tung Dang**, ID **3VnrjnYrskPMDsapTr8X**. Có thể thay bằng giọng nam khác qua Voice Library nếu tài khoản có quyền sử dụng.

## Chất lượng giọng

Thiết lập khởi đầu cho giọng kể chuyện: stability 0.55, similarity 0.85, style 0.05, speed 0.93×. Hãy nghe đoạn thử trước khi tạo bài dài; chất âm còn phụ thuộc Voice ID và quyền truy cập của tài khoản.

## Chẩn đoán

- Không thấy giọng tiếng Việt: dùng Microsoft Edge, bật Internet, cài Vietnamese Speech trong Windows rồi tải lại danh sách.
- Worker HTTP 401: Access Token nhập ở trang không khớp Secret.
- Worker HTTP 503: chưa có Secret ELEVENLABS_API_KEY.
- HTTP 429: giới hạn tốc độ hoặc credits ElevenLabs đã hết.
- Chế độ miễn phí trên máy đọc được nhưng không có MP3: đây là giới hạn của Web Speech API; MP3 là chức năng AI.
