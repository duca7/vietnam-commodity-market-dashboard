# Market Pulse

Dashboard tiếng Việt cho giá cà phê, hồ tiêu, sầu riêng và vàng. Next.js App Router hiển thị dữ liệu từ NestJS và PostgreSQL. Giá quan sát được, điểm lịch sử cuối ngày và thời điểm đồng bộ có trường riêng. Vàng miếng SJC 1 lượng TP.HCM có adapter iGold hoạt động. BOP Data cung cấp giá thu mua cà phê Robusta và hồ tiêu theo tỉnh. Cổng Thông tin thị trường nông sản cung cấp giá thương lái thu mua sầu riêng Ri6 tại Đồng Tháp. Ba mặt hàng này dùng API công khai, không cần key.

## Chạy bằng Docker

Cần Docker Engine và Docker Compose v2. Trên bản checkout mới, tạo cấu hình local và chạy stack.

```sh
cp .env.example .env
docker compose up -d --build
docker compose logs -f api
```

Mở [dashboard](http://localhost:3000), [Swagger](http://localhost:4000/api/docs) hoặc [health check](http://localhost:4000/api/health). Compose chờ PostgreSQL sẵn sàng, chạy migration và seed trước khi khởi động API. Lần đồng bộ iGold và hai nguồn nông sản công khai đầu tiên chạy nền khi API khởi động. Trong lúc chờ, giao diện hiển thị trạng thái chưa có giá. Volume `pgdata` giữ lịch sử sau khi khởi động lại.

```sh
docker compose exec api node apps/api/dist/cli.js
docker compose logs migrate
docker compose stop
```

## Phát triển local

Dùng Node 24 và pnpm 12.18.0. Có thể chạy riêng PostgreSQL bằng `docker compose up -d db` hoặc cấu hình `DATABASE_URL` cho một PostgreSQL hiện có. Giữ nguyên `.env` nếu đã cấu hình.

```sh
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm sync
pnpm dev
```

Seed có thể chạy lại và chỉ cập nhật danh mục, vùng, nhà cung cấp. CLI đồng bộ trả exit code khác 0 khi một nguồn đang bật bị lỗi. Mặc định Next.js dùng cổng 3000, NestJS dùng 4000. Nếu đổi cổng API, truyền `API_INTERNAL_URL` vào môi trường tiến trình Next.js cả lúc build và lúc chạy.

| Thành phần | Vị trí |
| --- | --- |
| Trang tổng quan, danh mục, chi tiết, phân tích, nguồn | `apps/web` |
| REST API, cron, adapter, chuẩn hóa và kiểm thử | `apps/api` |
| PostgreSQL schema, SQL constraints, migration và seed | `packages/db` |
| Hợp đồng dữ liệu TypeScript | `packages/contracts` |
| Reverse proxy, backup, cấu hình VPS | `infra` |

[ERD và kiến trúc](docs/architecture.md) · [Nguồn giá và cấu hình key](docs/providers.md) · [Triển khai VPS và phục hồi](docs/deployment.md)

## API và dữ liệu

Các route đọc dùng tiền VND, ngày thị trường tại Asia/Ho_Chi_Minh. Lọc theo `commodity`, `variety`, `grade`, `region`, `provider`, `marketType`, `seriesId`, `startDate`, `endDate`. Phân trang bằng `page` và `limit`. API lịch sử hỗ trợ `interval=day|week|month`. Giá và biến động giữa kg và lượng có đơn vị riêng.

```sh
curl 'http://localhost:4000/api/market/overview'
curl 'http://localhost:4000/api/prices/history?commodity=gold&interval=day'
curl 'http://localhost:4000/api/providers/status'
```

Lịch mặc định cho iGold là phút thứ 05 mỗi giờ. Hai nguồn nông sản công khai đồng bộ lúc 15:30 giờ Việt Nam mỗi ngày (PUBLIC_CROP_CRON). DLPL có lịch riêng mỗi ngày. API vẫn truy xuất được bản ghi cũ khi provider gián đoạn. Trang nguồn công khai thời điểm thành công gần nhất. Mock chỉ tồn tại trong fixture của bộ test, chạy ở schema kiểm thử riêng.

## Kiểm tra

```sh
pnpm lint
pnpm test
pnpm test:db
pnpm build
```

`test:db` cần quyền tạo schema trên PostgreSQL local đã cấu hình. Test tự tạo schema tên ngẫu nhiên, migrate, seed, chạy đồng bộ đồng thời, kiểm tra trùng lặp, bản sửa và rollback, rồi dọn schema đó. Bộ test đơn vị kiểm tra ngày Việt Nam, khoảng trống lịch sử, báo giá thiếu một chiều và dữ liệu cũ.

Ngưỡng ra mắt công khai là có giá thật của vàng và ít nhất một loại nông sản có quyền hiển thị. Dashboard hiện dùng tiếng Việt. Ảnh trang chủ chỉ tải trên màn hình rộng. Chuyển động tôn trọng tùy chọn giảm chuyển động của thiết bị.
