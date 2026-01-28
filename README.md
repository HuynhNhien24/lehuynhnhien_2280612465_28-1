# Products - JSON → Object → UI

## Yêu cầu
- Copy data JSON về (đã đặt trong `data.js`)
- Convert JSON sang object (`Product.fromApiJson()` trong `app.js`)
- Hiển thị danh sách sản phẩm dạng card
- Có thể fetch trực tiếp từ API: `https://api.escuelajs.co/api/v1/products`

## Chạy
- Mở `index.html` bằng trình duyệt.
- Mặc định hiển thị **data local**.
- Bấm **Fetch từ API** để lấy dữ liệu thật (nếu lỗi sẽ fallback về local).

## File
- `index.html`: UI
- `styles.css`: giao diện
- `data.js`: JSON mẫu (copy từ đề)
- `app.js`: convert object + render

