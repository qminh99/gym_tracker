# RepLog

[Mở RepLog trên Vercel](https://showupandwork.vercel.app/) · [Truy cập bản GitHub Pages cũ](https://qminh99.github.io/gym_tracker/)

RepLog là ứng dụng ghi nhật ký tập gym bằng tiếng Việt. Bạn có thể chọn buổi tập theo lịch linh hoạt, đối chiếu từng set với lần tập trước và theo dõi tiến độ ngay cả khi mất mạng.

Vercel tự triển khai nhánh `main`. GitHub Actions tiếp tục cập nhật bản Pages. Nhật ký khách trên Vercel, GitHub Pages và localhost được lưu riêng. Để xem lại các buổi đã ghi, mở đúng địa chỉ và trình duyệt đã dùng trước đó.

Chạy `npm ci` rồi `npm run dev` để phát triển. Dùng `npm run build` và `npm run preview -- --host 127.0.0.1` để chạy bản PWA tại http://127.0.0.1:43187. Khi bản preview đang chạy, chạy `npm test` với Google Chrome đã cài để thử luồng ghi tập và tải lại ngoại tuyến trong hồ sơ tạm.

Để cài trên điện thoại, phục vụ nội dung thư mục `dist` tại thư mục gốc của một website HTTPS. Mở trang khi có mạng lần đầu. Trên Safari của iPhone, dùng Chia sẻ → Thêm vào Màn hình chính. Trên Chrome Android, dùng menu cài đặt ứng dụng.

Nhật ký khách chỉ lưu trong localStorage theo thiết bị, trình duyệt và địa chỉ trang (gồm cổng). Xoá dữ liệu trang sẽ xoá nhật ký. Chạm vào số của set để cuộn chọn tạ và rep. Chọn số kg nguyên rồi chọn 0.0 hoặc 0.5 ở cột Thập phân. Cột Lần trước lấy lần gần nhất đã tập từng bài. Dấu — nghĩa là chưa có số liệu cho set đó. Mức tạ vừa chọn được điền vào các set sau còn trống. Với superset, chỉnh từng bài rồi đánh dấu cả vòng. Đánh dấu từng set đã xong, sau đó chọn Hoàn thành và Lưu buổi tập. Tên bài dùng để đối chiếu các lần tập, kể cả khi đổi mẫu. Đổi tên bài sẽ tạo một chuỗi theo dõi mới.

## Tiến độ

Chọn một trong sáu chỉ số để so sánh 7, 30, 90 hoặc 365 ngày gần nhất với kỳ liền trước. Kéo trên biểu đồ để xem số liệu đến từng ngày. Mỗi vòng superset tính là một set. Tổng rep tính cả hai bài trong vòng và cả hai bên đối với bài một bên. Khối lượng bằng kg × rep, loại tạ hỗ trợ và bài tính theo giây. Thời lượng tính từ lúc bắt đầu tới lúc lưu, trừ khoảng tạm dừng. Nếu thiếu thời lượng buổi cũ, tổng thời gian hiển thị dấu gạch ngang.

Lịch hiển thị ba tháng, mỗi hàng bắt đầu từ thứ hai. Chạm chấm cam để xem các buổi của ngày đó.


## Tài khoản và đồng bộ

Chọn Đăng nhập → Tạo tài khoản, nhập Gmail và đặt mật khẩu riêng cho RepLog. Bạn sẽ đăng nhập ngay sau khi đăng ký. Hãy dùng Gmail của mình để có thể đặt lại mật khẩu. Vào Tài khoản → Nhập vào tài khoản trên trình duyệt từng ghi tập để sao chép nhật ký khách. Bản khách vẫn còn trên máy. Các buổi trùng thời điểm bắt đầu được bỏ qua.

Buổi đang tập, lịch sử và mẫu tập đồng bộ qua Firestore. Nếu hai máy cùng sửa một buổi, lần ghi sau có thể thay thế lần trước. Trên máy cá nhân, chọn Ghi nhớ để có bộ nhớ đệm ngoại tuyến. Trên máy mượn, dùng cửa sổ riêng tư, bỏ chọn Ghi nhớ, đợi Đã đồng bộ và đăng xuất trước khi đóng.

## Chuyển hồ sơ

Vào Tài khoản → Thêm hồ sơ và đăng nhập bằng Gmail thứ hai. Khi cả hai tài khoản đã đăng nhập, vào Tài khoản → Chuyển hồ sơ để mở nhật ký còn lại. Trong lúc tập, dùng biểu tượng người ở giữa hai nút Tạm dừng và Hoàn thành. Đợi đồng bộ xong trước khi chuyển.

Mỗi hồ sơ có lựa chọn Ghi nhớ riêng. Bất kỳ ai mở được phiên trình duyệt này đều có thể chuyển giữa hai hồ sơ đã đăng nhập. Trên thiết bị dùng chung, đăng xuất từng hồ sơ trước khi rời máy.

## Kiểm thử đồng bộ

Dùng Firebase CLI với Java và Chrome. Chạy từng lệnh ở một cửa sổ dòng lệnh riêng.

```sh
firebase emulators:start --project demo-replog --only auth,firestore
VITE_USE_EMULATORS=true npm run dev -- --host 127.0.0.1 --port 43188 --strictPort
node verify-sync.mjs
```

Bản thử nghiệm dùng tài khoản giả lập. Quy tắc trong `firestore.rules` cần được triển khai riêng bằng Firebase CLI khi thay đổi.
