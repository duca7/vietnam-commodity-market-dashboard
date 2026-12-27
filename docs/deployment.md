# Triển khai một VPS

Cần VPS chạy Docker Compose v2, domain đã trỏ DNS về VPS, mở cổng 80/443 cho Caddy. Dùng bộ Compose production bên dưới để chỉ reverse proxy công bố cổng ra Internet.

1. Sao chép source và lockfile lên VPS. Tạo `.env` từ mẫu, đặt `POSTGRES_PASSWORD` ngẫu nhiên dài (ví dụ chuỗi hex), `DOMAIN` là tên miền thực và `WEB_ORIGIN=https://<tên-miền>`. Các secret của provider chỉ truyền cho backend. Đặt quyền đọc file môi trường cho tài khoản vận hành.
2. Kiểm tra quyền công bố và ít nhất một luồng nông sản trước ngày ra mắt. Chi tiết ở [hồ sơ nguồn](providers.md).
3. Chạy các lệnh sau từ thư mục gốc. Volume lưu chứng chỉ Caddy, database và các bản backup được tạo độc lập.

```sh
docker compose -f compose.yaml -f infra/production.yaml config --quiet
docker compose -f compose.yaml -f infra/production.yaml up -d --build
docker compose -f compose.yaml -f infra/production.yaml ps
docker compose -f compose.yaml -f infra/production.yaml logs migrate api proxy backup
```

Kiểm tra `https://<tên-miền>/api/health`, `/api/providers/status`, `/api/docs` và trang chủ. Theo dõi mã HTTP, lần chạy thất bại, tuổi của `lastSuccess` và ngày giá trả về từ `/api/prices/latest`. Caddy tự xin và gia hạn HTTPS sau khi DNS và cổng kết nối sẵn sàng.

## Sao lưu và khôi phục

Container backup chạy `pg_dump -Fc` mỗi 24 giờ, kiểm tra mục lục với `pg_restore --list`, sau đó đổi tên bản sao hoàn chỉnh. Volume giữ khoảng bảy ngày. Để chịu được mất VPS, sao chép bản dump hoàn chỉnh sang kho lưu trữ độc lập do chủ hệ thống quản lý.

Định kỳ kiểm thử khôi phục vào một database trống riêng. Ví dụ dưới đây chạy ở thư mục gốc trên VPS. Chọn tên database diễn tập chưa tồn tại. Lệnh `createdb` dừng nếu tên đã được dùng.

```sh
set -eu
dc() { docker compose -f compose.yaml -f infra/production.yaml "$@"; }
mkdir -p .local
dc exec -T backup sh -ec 'file=$(ls -t /backups/pulse-*.dump | head -1); test -n "$file"; cat "$file"' > .local/restore.dump
dc exec -T db sh -ec 'createdb -U "$POSTGRES_USER" pulse_restore_check'
dc exec -T db sh -ec 'pg_restore --exit-on-error --no-owner -U "$POSTGRES_USER" -d pulse_restore_check' < .local/restore.dump
dc exec -T db sh -ec 'psql -U "$POSTGRES_USER" -d pulse_restore_check -c "TABLE \"Commodity\";"'
```

Đối chiếu số báo giá theo provider, bản ghi cuối cùng và migration của bản phục hồi với thời điểm backup. Khi cập nhật production, tạo dump trước migration, build image từ revision đã chọn, chạy lại lệnh Compose và kiểm tra health, Swagger, trạng thái nguồn và một truy vấn lịch sử. Giữ revision và bản dump tương ứng để có thể phục hồi ứng dụng cùng dữ liệu.
