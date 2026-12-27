# Kiến trúc MARKET PULSE

Next.js gọi REST của NestJS qua cùng origin. Backend đọc PostgreSQL qua Prisma. Scheduler và CLI dùng chung adapter, transaction và khóa advisory theo provider. Mỗi chuỗi đại diện cho một nguồn, sản phẩm, giống/hạng, địa bàn, nhà công bố, thị trường và đơn vị. Phần overview lấy chuỗi đầu tiên đã đăng ký của mặt hàng, kèm nhãn sản phẩm và địa bàn. Thay provider tạo chuỗi mới.

```mermaid
erDiagram
  Commodity ||--o{ CommodityVariant : contains
  CommodityVariant ||--o{ PriceSeries : identifies
  Region o|--o{ PriceSeries : covers
  DataProvider ||--o{ PriceSeries : supplies
  PriceSeries ||--o{ PriceQuote : records
  DataProvider ||--o{ DataSyncLog : runs
  Commodity o|--o{ DataSyncLog : tracks
  DataSyncLog ||--o{ PriceQuote : saves
```

Schema và migration nằm trong `packages/db/prisma`. Database kiểm tra hình dạng báo giá, quan hệ giữa loại giá và chuỗi, số tiền dương, khoảng giá hợp lệ và khóa duy nhất (seriesId, recordKind, observationKey). Quan sát trùng bỏ qua, bản sửa cập nhật trong cùng transaction với bộ đếm đồng bộ. Lỗi giữa batch rollback toàn bộ lần ghi. Nhật ký thất bại lưu mã lỗi đã lọc. Truy vấn history chọn giá chốt do nguồn công bố, hoặc báo giá cuối cùng quan sát được trong ngày. Với interval tuần/tháng, trả điểm có thật cuối cùng trong mỗi kỳ.

API trả `{ data }` và thêm `meta` khi phân trang theo chuỗi. Swagger ở `/api/docs`. Lỗi validation và HTTP dùng mã trạng thái chuẩn của NestJS. Ngày truy vấn theo giờ Việt Nam, tối đa 731 ngày mỗi truy vấn. Số tiền lưu Decimal trong DB và trả về dạng số theo đơn vị ghi trên chuỗi. Các DTO dùng chung nằm trong `packages/contracts`.
