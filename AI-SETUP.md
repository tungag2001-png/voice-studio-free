# Voice Studio — triển khai chế độ AI

Website chính vẫn được xuất bản bằng GitHub Pages. Chế độ đọc miễn phí dùng giọng có sẵn trên thiết bị; chế độ AI dùng Cloudflare Worker làm cổng bảo vệ API key trước khi gọi ElevenLabs.

## Cấu hình Cloudflare Builds

Repository: `tungag2001-png/voice-studio-free`, branch `main`.

- Project / Worker name: **voice-studio-free** (phải khớp chính xác với `name` trong `wrangler.toml`).
- Root directory: `/`
- Build command: để trống (dự án Worker không cần build step riêng).
- Deploy command: `npx wrangler deploy`
- Preview command: `npx wrangler preview`

Không thêm `worker.js` vào cuối lệnh deploy; Wrangler đọc entrypoint từ `wrangler.toml`. Trong Cloudflare Workers Builds, Wrangler dùng phiên bản khai báo trong `package.json`.

## Thêm hai Secret ở runtime

Cloudflare Dashboard → Workers & Pages → `voice-studio-free` → Settings → Variables and Secrets → Add → chọn **Secret**:

1. `ELEVENLABS_API_KEY`: API key của tài khoản ElevenLabs.
2. `VOICE_STUDIO_ACCESS_TOKEN`: một chuỗi bí mật ngẫu nhiên do bạn tạo, tối thiểu 32 ký tự.

Không đặt hai giá trị này trong GitHub hoặc trong mã HTML. Sau khi thêm Secret, redeploy Worker để chắc chắn phiên bản mới nhận được binding.

## Kết nối từ website

Mở https://tungag2001-png.github.io/voice-studio-free/:

1. Nhập URL Worker có dạng `https://voice-studio-free.<subdomain>.workers.dev`.
2. Nhập mã `VOICE_STUDIO_ACCESS_TOKEN` vào ô mã truy cập.
3. Nhấn **Kiểm tra máy chủ**. Khi cả hai Secret đã được cấu hình, trạng thái sẽ báo kết nối thành công.
4. Ứng dụng mặc định chọn **Tung Dang** (giọng nam miền Bắc, trầm ấm) với Voice ID `3VnrjnYrskPMDsapTr8X`. Nhấn **Tải giọng tiếng Việt** để xem giọng tài khoản bạn được phép dùng và đổi giọng nếu muốn.
5. Nhập văn bản và nhấn **TẠO GIỌNG AI MP3**.

## Ghi chú về giọng và hạn mức

- Worker dùng model `eleven_flash_v2_5`, có hỗ trợ tiếng Việt. Cấu hình khởi đầu cho giọng kể chuyện: stability 0.55, similarity 0.85, style 0.05 và speed 0.93×; đây là mức khởi điểm để thử nghe, không đảm bảo mọi giọng sẽ hợp như nhau.
- Endpoint giọng dùng `/v2/voices`; quyền truy cập Voice Library có thể khác nhau tùy gói tài khoản. Nếu danh sách API không có giọng bạn muốn, bạn có thể nhập Voice ID của một giọng mà tài khoản được phép dùng.
- Gói miễn phí của ElevenLabs hiện hiển thị 10.000 credits/tháng nhưng không có giấy phép thương mại. Nội dung đăng chia sẻ từ gói miễn phí phải ghi công ElevenLabs theo điều khoản của họ. Kiểm tra trang giá và điều khoản trước khi sử dụng cho mục đích kiếm tiền, quảng cáo hoặc khách hàng.
- Văn bản được gửi qua Worker tới ElevenLabs để tổng hợp. Chế độ giọng đọc thiết bị không gửi văn bản lên máy chủ.
- Worker có kiểm tra Origin và mã truy cập cá nhân, nhưng trước khi chia sẻ với nhiều người cần cấu hình Cloudflare rate limiting cho endpoint `/tts`.

## Chẩn đoán nhanh

- `/health` báo thiếu Secret: thêm đúng tên Secret tại Worker runtime rồi Deploy lại.
- HTTP 401: mã truy cập nhập trong trang không trùng `VOICE_STUDIO_ACCESS_TOKEN`.
- HTTP 429: chạm giới hạn tốc độ hoặc hạn mức ElevenLabs.
- Build fail: kiểm tra tên Worker trong trang Cloudflare có đúng `voice-studio-free`; Deploy command phải là `npx wrangler deploy`; Root directory là `/`.


## Cài giọng tiếng Việt miễn phí trên laptop Windows 10

Windows 10 có giọng TTS tiếng Việt nam tên **An**. Trang Microsoft liệt kê Vietnamese — male voice An. Để cài:

1. Nhấn **Windows + Ctrl + N** để mở Narrator Settings.
2. Trong mục giọng của Narrator, chọn **Add legacy voices** để mở Speech settings.
3. Trong **Manage voices**, chọn **Add voices**.
4. Tìm **Vietnamese / Tiếng Việt**, chọn **Add** và đợi Windows tải xong.
5. Đóng hẳn Chrome/Edge, mở lại Voice Studio và bấm **Tải lại danh sách giọng**. Ứng dụng chỉ hiện giọng có mã ngôn ngữ `vi`, không tự chuyển sang tiếng Anh khi thiếu giọng Việt.

Tham khảo: https://support.microsoft.com/vi-vn/accessibility/windows/narrator/appendix-a-supported-languages-and-voices
