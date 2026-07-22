# Tính Tiền Xe — Hướng dẫn cài đặt

App này lưu dữ liệu trực tiếp trong Google Sheet của bạn, thông qua một API trung gian gọi là Google Apps Script.

## Bước 1 — Gắn API vào Google Sheet

1. Mở Google Sheet của bạn.
2. Vào menu **Extensions (Tiện ích) → Apps Script**.
3. Xoá hết code mẫu đang có, dán toàn bộ nội dung file `apps-script/Code.gs` (trong thư mục này) vào.
4. Bấm **Deploy (Triển khai) → New deployment (Triển khai mới)**.
   - Chọn loại: **Web app**.
   - Execute as (Thực thi với tư cách): **Me (Tôi)**.
   - Who has access (Ai có quyền truy cập): **Anyone (Bất kỳ ai)**.
5. Bấm **Deploy**, cho phép quyền truy cập khi được hỏi.
6. Copy **URL Web app** (dạng `https://script.google.com/macros/s/xxxxx/exec`).

Script sẽ tự tạo 2 tab mới trong Sheet của bạn khi chạy lần đầu:
- `DANG_NHAP` — danh sách tài khoản (username, password, role, displayName)
- `BAC_GIA` — bậc giá lũy tiến của từng tài xế
- `Lich su cuoc` — lịch sử cuốc xe (dùng lại tab bạn đã có sẵn nếu trùng tên, hoặc tạo mới)

## Bước 2 — Tạo tài khoản quản trị đầu tiên

Mở tab `DANG_NHAP` trong Sheet, tự tay gõ dòng đầu tiên:

| username | password | role | displayName |
|---|---|---|---|
| admin | (mật khẩu bạn chọn) | admin | Quản trị viên |

Tài khoản này xem được toàn bộ tài xế. Các tài xế khác sẽ tự đăng ký qua app (role tự động là `driver`).

## Bước 3 — Gắn URL vào code

Mở file `src/App.jsx`, tìm dòng gần đầu file:

```js
const API_URL = "DÁN_URL_APPS_SCRIPT_CỦA_BẠN_VÀO_ĐÂY";
```

Thay bằng URL bạn đã copy ở Bước 1.

## Bước 4 — Chạy thử ở máy (tuỳ chọn)

```
npm install
npm run dev
```

## Bước 5 — Đưa lên GitHub rồi deploy Vercel

1. Đưa toàn bộ thư mục này lên một repo GitHub (thay cho file `.jsx` lẻ trước đó).
2. Vào [vercel.com/new](https://vercel.com/new), chọn **Import** repo này.
3. Vercel tự nhận đây là dự án Vite — bấm **Deploy** là xong.

## Lưu ý quan trọng

- Đây là app quản lý nội bộ đơn giản, mật khẩu lưu dạng chữ thường trong Sheet — **không dùng cho dữ liệu nhạy cảm/tài chính lớn**. Nếu cần bảo mật cao hơn, nên chuyển sang một cơ sở dữ liệu thực (Supabase/Firebase) có mã hoá mật khẩu.
- Ai có URL Apps Script đều gọi được API (không yêu cầu đăng nhập Google), vì Google Sheet không hỗ trợ xác thực người dùng cuối theo kiểu này. Không chia sẻ URL đó công khai ngoài phạm vi đội xe của bạn.
- Google Apps Script có giới hạn số lượt gọi/ngày (miễn phí, nhưng đủ dùng cho một đội xe nhỏ).
